// Sets the admin portal password for this machine's builds/dev server.
// Stores only a PBKDF2-SHA256 hash, in .env.local (git-ignored), never in the repo.
//
//   node scripts/set-admin-password.mjs        (type the password, then Enter)
//
// Restart `npm run dev` afterwards. Note: Vite embeds the hash in the built bundle,
// so use a long password: a short one can be brute-forced from the hash offline.
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const ITERATIONS = 600_000
const ENV_FILE = new URL('../.env.local', import.meta.url)

const rl = createInterface({ input: process.stdin, output: process.stdout })
const password = await new Promise((resolve) => rl.question('New admin password: ', (a) => { rl.close(); resolve(a) }))
if (password.length < 6) {
  console.error('Password too short.')
  process.exit(1)
}
if (password.length < 12) console.warn('Warning: use 12+ characters before this bundle is ever deployed.')

const salt = randomBytes(16)
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256')
// ':' separators, not '$': Vite expands $VARS inside .env values.
const value = `pbkdf2-sha256:${ITERATIONS}:${salt.toString('base64')}:${hash.toString('base64')}`
const line = `VITE_ADMIN_PASSWORD_HASH=${value}`
const current = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : ''
const rest = current.split(/\r?\n/).filter((l) => l && !l.startsWith('VITE_ADMIN_PASSWORD_HASH='))
writeFileSync(ENV_FILE, `${[...rest, line].join('\n')}\n`)
console.log('Saved the admin password hash to .env.local. Restart the dev server.')
