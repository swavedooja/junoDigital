// Summarises a discovery run: which data calls the portal made, their parameters
// and the shape (keys, not values) of what they returned, plus downloaded reports.
//
//   npm run swiggy:summarize            (latest run)
//   npm run swiggy:summarize -- <dir>   (a specific run folder)
//
// Writes summary.md next to network.jsonl. The summary holds key names and
// counts only, so it is safe to paste into a chat or a discovery note.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { paths } from '../src/config.mjs'

const runDir =
  process.argv[2] ||
  (existsSync(paths.discovery) &&
    join(paths.discovery, readdirSync(paths.discovery).sort().at(-1) ?? ''))
if (!runDir || !existsSync(join(runDir, 'network.jsonl'))) {
  console.error('No discovery run found. Run: npm run swiggy:discover')
  process.exit(1)
}

const lines = readFileSync(join(runDir, 'network.jsonl'), 'utf8').split('\n').filter(Boolean)
const entries = lines.map((l) => JSON.parse(l))

// Shape of a JSON value: object keys with their types, arrays by their first item.
const shape = (value, depth = 0) => {
  if (Array.isArray(value)) return value.length ? [`array(${value.length})`, shape(value[0], depth)] : 'array(0)'
  if (value && typeof value === 'object') {
    if (depth >= 3) return `object{${Object.keys(value).length} keys}`
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v, depth + 1)]))
  }
  return value === null ? 'null' : typeof value
}

const groups = new Map()
for (const e of entries.filter((x) => x.path)) {
  // Collapse numeric ids in paths so /orders/123 and /orders/456 group together.
  const key = `${e.method} ${e.host}${e.path.replace(/\/\d{3,}(?=\/|$)/g, '/:id')}`
  const g = groups.get(key) ?? { count: 0, statuses: new Set(), queryKeys: new Set(), pages: new Set(), sample: null }
  g.count += 1
  g.statuses.add(e.status)
  Object.keys(e.query ?? {}).forEach((k) => g.queryKeys.add(k))
  if (e.pageUrl) g.pages.add(new URL(e.pageUrl).pathname)
  if (!g.sample && e.responseBody && typeof e.responseBody === 'object') g.sample = e
  if (e.note) g.note = e.note
  groups.set(key, g)
}

const downloads = entries.filter((e) => e.download).map((e) => basename(e.download))

let out = `# Swiggy discovery summary\n\nRun: ${basename(runDir)}\nData responses: ${entries.length - downloads.length}\n\n`
out += `## Downloads (${downloads.length})\n\n${downloads.map((d) => `- ${d}`).join('\n') || '- none'}\n\n`
out += `## Data calls (${groups.size})\n\n`
for (const [key, g] of [...groups].sort((a, b) => b[1].count - a[1].count)) {
  out += `### ${key}\n\n- calls: ${g.count}, status: ${[...g.statuses].join(', ')}\n`
  if (g.queryKeys.size) out += `- query params: ${[...g.queryKeys].join(', ')}\n`
  if (g.pages.size) out += `- seen on pages: ${[...g.pages].join(', ')}\n`
  if (g.note) out += `- ${g.note}\n`
  if (g.sample?.requestBody && typeof g.sample.requestBody === 'object') {
    out += `- request body shape:\n\n\`\`\`json\n${JSON.stringify(shape(g.sample.requestBody), null, 2)}\n\`\`\`\n`
  }
  if (g.sample) out += `- response shape:\n\n\`\`\`json\n${JSON.stringify(shape(g.sample.responseBody), null, 2)}\n\`\`\`\n`
  out += '\n'
}

writeFileSync(join(runDir, 'summary.md'), out)
console.log(out)
console.log(`Saved: ${join(runDir, 'summary.md')}`)
