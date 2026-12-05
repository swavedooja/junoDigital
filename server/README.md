# Juno Insights server (local POC)

Runs only on a Juno machine. The public website never calls it and doesn't depend on it.

| Piece | Tech | Status |
|-------|------|--------|
| Swiggy connector | Playwright driving your installed Chrome, visible window | Phase 1: discovery tools ready, extractor waits on discovery |
| Store | SQLite via Node's built-in `node:sqlite` (no native install) | Phase 2 |
| API | Express | Phase 2 |
| Dashboard | `/merchant` in the main app, Recharts | Phase 3 |

## Setup (once)

```sh
cd server
npm install
```

Outlet details are real merchant data, so they're kept out of this public repo. Copy
`config.example.json` to `%USERPROFILE%\.juno-insights\config.json` and fill it in.
Everything private lives in that folder: the browser profile holding the Swiggy login,
discovery captures, downloaded reports, extracts and the database.
Override the location with `JUNO_INSIGHTS_HOME`.

## Phase 1: discovery

```sh
npm run swiggy:discover     # opens Chrome; you log in and browse, it records
npm run swiggy:summarize    # endpoint list + response shapes (keys only)
```

1. Log in yourself (phone + OTP). The session is saved in the local profile.
2. Pick the outlet, open **Reports** and **Orders**, change date ranges and download any
   sales/orders report.
3. Press Enter in the terminal to snapshot a page (screenshot + HTML).
4. Note the portal's own totals for one date range. We check the extraction against them.

The script never clicks anything. Login/OTP calls are logged without their bodies, and
token/password/OTP/cookie fields are masked. Downloaded reports and page snapshots
still contain the outlet's real business data, so keep the folder private.

Data-source preference, from most to least reliable: **report export (CSV/XLSX)** →
**the portal's own JSON data calls** → **HTML selectors** (last resort). The extractor is
written only after discovery shows which of these actually exists.
