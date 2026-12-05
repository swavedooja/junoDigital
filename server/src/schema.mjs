// The normalized daily record every connector produces (one row per outlet, platform
// and IST calendar date). Any metric the platform doesn't provide stays null: never
// derive or guess a value the source didn't give us, except where noted.
//
// Money is integer paise (₹123.45 → 12345) to avoid floating-point drift.
//
// {
//   date: 'YYYY-MM-DD',                  IST business date
//   outletId: string,
//   platform: 'swiggy',
//   totalOrders: integer | null,
//   completedOrders: integer | null,
//   cancelledOrders: integer | null,
//   salesAmountPaise: integer | null,    as the portal reports it; note which figure (gross/net) in `source`
//   averageOrderValuePaise: integer | null,
//   source: string,                      which report/call the numbers came from
//   extractedAt: ISO-8601 UTC timestamp
// }

export const METRICS = ['totalOrders', 'completedOrders', 'cancelledOrders', 'salesAmountPaise', 'averageOrderValuePaise']

const isIntOrNull = (v) => v === null || (Number.isInteger(v) && v >= 0)

export function validateDailyRecord(r) {
  const errors = []
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r?.date ?? '')) errors.push('date must be YYYY-MM-DD')
  if (typeof r?.outletId !== 'string' || !r.outletId) errors.push('outletId is required')
  if (r?.platform !== 'swiggy') errors.push('platform must be "swiggy"')
  for (const m of METRICS) if (!isIntOrNull(r?.[m])) errors.push(`${m} must be a non-negative integer or null`)
  if (typeof r?.source !== 'string' || !r.source) errors.push('source is required')
  if (Number.isNaN(Date.parse(r?.extractedAt))) errors.push('extractedAt must be an ISO timestamp')
  return errors
}

// Rupee string/number from a report → integer paise. Returns null for blanks.
export function rupeesToPaise(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(String(value).replace(/[₹,\s]/g, ''))
  if (!Number.isFinite(n)) throw new Error(`Not a money value: ${value}`)
  return Math.round(n * 100)
}
