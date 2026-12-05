// Where the POC keeps everything that must never enter the (public) repo:
// the browser profile holding the Swiggy login, discovery captures, downloads,
// extracted JSON and the SQLite database. Default: ~/.juno-insights
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const DATA_DIR = process.env.JUNO_INSIGHTS_HOME || join(homedir(), '.juno-insights')

export const paths = {
  config: join(DATA_DIR, 'config.json'),
  swiggyProfile: join(DATA_DIR, 'swiggy-profile'),
  discovery: join(DATA_DIR, 'discovery'),
  extracts: join(DATA_DIR, 'extracts'),
  database: join(DATA_DIR, 'insights.db'),
}

export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true })
  return dir
}

// Outlet details are real merchant data, so they live in ~/.juno-insights/config.json,
// not in the repo. See server/config.example.json for the shape.
export function loadConfig() {
  if (!existsSync(paths.config)) {
    throw new Error(
      `Missing ${paths.config}. Copy server/config.example.json there and fill in the outlet details.`,
    )
  }
  const config = JSON.parse(readFileSync(paths.config, 'utf8'))
  const outlet = config?.swiggy?.outlet
  if (!outlet?.id) throw new Error(`${paths.config}: swiggy.outlet.id is required.`)
  return config
}
