// Opens a visible browser on a persistent profile kept outside the repo, so a
// manual Swiggy login (OTP) survives between runs. Credentials are never stored
// by this code: the login lives only in the browser profile's cookies.
import { chromium } from 'playwright'
import { ensureDir, paths } from '../config.mjs'

export async function openSwiggyBrowser({ channel = 'chrome' } = {}) {
  ensureDir(paths.swiggyProfile)
  const options = {
    headless: false,
    viewport: null, // use the real window size
    acceptDownloads: true,
  }
  try {
    return await chromium.launchPersistentContext(paths.swiggyProfile, { ...options, channel })
  } catch (error) {
    if (!channel) throw error
    console.warn(`Could not start "${channel}" (${error.message.split('\n')[0]}).`)
    console.warn('Falling back to Playwright Chromium. If that fails, run: npx playwright install chromium')
    return chromium.launchPersistentContext(paths.swiggyProfile, options)
  }
}
