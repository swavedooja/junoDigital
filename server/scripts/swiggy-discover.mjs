// Phase 1 discovery. Opens the Swiggy partner portal in a visible browser and
// records what the portal itself loads while YOU browse: JSON responses from its
// own data calls, any report you download, and on-demand page snapshots.
// This script never clicks or submits anything. You drive the browser.
//
//   npm run swiggy:discover
//
// In this terminal:  Enter = snapshot current page (screenshot + HTML)
//                    q + Enter = finish (or just close the browser)
//
// Everything is written to ~/.juno-insights/discovery/<timestamp>/ (outside the repo).
import { appendFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { ensureDir, loadConfig, paths } from '../src/config.mjs'
import { openSwiggyBrowser } from '../src/swiggy/browser.mjs'

const config = loadConfig()
const { portalUrl = 'https://partner.swiggy.com/', browserChannel = 'chrome', outlet } = config.swiggy

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const runDir = ensureDir(join(paths.discovery, stamp))
const downloadsDir = ensureDir(join(runDir, 'downloads'))
const snapshotsDir = ensureDir(join(runDir, 'snapshots'))
const networkLog = join(runDir, 'network.jsonl')

// Login/OTP traffic carries phone numbers, OTPs and tokens: record that the call
// happened, never its bodies. Secret-looking keys are masked everywhere else.
const AUTH_URL = /login|logout|otp|auth|token|session|password|captcha/i
const SECRET_KEY = /token|authorization|password|passwd|otp|secret|cookie|session/i
const MAX_BODY_BYTES = 2_000_000

const redact = (value) => {
  if (Array.isArray(value)) return value.map(redact)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, SECRET_KEY.test(k) ? '[redacted]' : redact(v)]),
    )
  }
  return value
}

const parseMaybeJson = (text) => {
  if (text == null) return null
  try {
    return redact(JSON.parse(text))
  } catch {
    return text.length > 2000 ? `${text.slice(0, 2000)}…[truncated]` : text
  }
}

let recorded = 0
const record = async (response) => {
  const request = response.request()
  const type = request.resourceType()
  const contentType = response.headers()['content-type'] || ''
  if (!['xhr', 'fetch'].includes(type) && !contentType.includes('json')) return

  const url = new URL(response.url())
  const entry = {
    at: new Date().toISOString(),
    method: request.method(),
    host: url.host,
    path: url.pathname,
    query: Object.fromEntries([...url.searchParams].map(([k, v]) => [k, SECRET_KEY.test(k) ? '[redacted]' : v])),
    status: response.status(),
    contentType,
    pageUrl: response.frame()?.url?.() ?? null,
    // Names only, never values: tells us how calls are authorised without storing the secret.
    requestHeaderNames: Object.keys(request.headers()).sort(),
  }
  if (AUTH_URL.test(url.pathname)) {
    entry.note = 'auth-related: bodies not recorded'
  } else {
    entry.requestBody = parseMaybeJson(request.postData())
    if (contentType.includes('json')) {
      try {
        const body = await response.body()
        entry.responseBytes = body.length
        entry.responseBody = body.length <= MAX_BODY_BYTES ? parseMaybeJson(body.toString('utf8')) : '[too large]'
      } catch (error) {
        entry.responseBody = `[unreadable: ${error.message.split('\n')[0]}]`
      }
    }
  }
  appendFileSync(networkLog, `${JSON.stringify(entry)}\n`)
  recorded += 1
}

const saveDownload = async (download) => {
  const file = join(downloadsDir, `${Date.now()}-${download.suggestedFilename()}`)
  await download.saveAs(file)
  console.log(`  ⬇  saved download: ${file}`)
  appendFileSync(networkLog, `${JSON.stringify({ at: new Date().toISOString(), download: file, from: download.url() })}\n`)
}

const watchPage = (page) => {
  page.on('download', (d) => saveDownload(d).catch((e) => console.error('  download failed:', e.message)))
}

console.log(`Recording to ${runDir}`)
const context = await openSwiggyBrowser({ channel: browserChannel })
context.on('response', (r) => record(r).catch(() => {}))
context.pages().forEach(watchPage)
context.on('page', watchPage)

const page = context.pages()[0] ?? (await context.newPage())
await page.goto(portalUrl, { waitUntil: 'domcontentloaded' }).catch((e) => console.error(e.message))

console.log(`
Browser is open on ${portalUrl}
1. Log in yourself (phone + OTP). The login is kept in the local profile for next time.
2. Select outlet ${outlet.id}${outlet.name ? ` (${outlet.name})` : ''}.
3. Open Reports and Orders. Change the date range a few times (e.g. yesterday, last 7 days,
   a custom month), and download any sales/orders report on offer.
4. Write down the portal's own totals for one date range so we can check the extraction.
Read-only: don't accept, reject or edit anything in this window.

Enter = snapshot this page    q + Enter = finish
`)

let snapshotCount = 0
const snapshot = async () => {
  const current = context.pages().at(-1)
  if (!current) return
  snapshotCount += 1
  const base = join(snapshotsDir, String(snapshotCount).padStart(2, '0'))
  await current.screenshot({ path: `${base}.png`, fullPage: true })
  writeFileSync(`${base}.html`, await current.content())
  writeFileSync(`${base}.url.txt`, current.url())
  console.log(`  📸 snapshot ${snapshotCount}: ${current.url()}`)
}

let finished = false
const finish = async () => {
  if (finished) return
  finished = true
  rl.close()
  await context.close().catch(() => {})
  console.log(`\nDone. ${recorded} data responses, ${snapshotCount} snapshots.\nRun: npm run swiggy:summarize`)
  process.exit(0)
}

const rl = createInterface({ input: process.stdin })
rl.on('line', (line) => {
  if (line.trim().toLowerCase() === 'q') finish()
  else snapshot().catch((e) => console.error('  snapshot failed:', e.message))
})
context.on('close', finish)
