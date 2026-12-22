const parts = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day, date: new Date(Date.UTC(year, month - 1, day)) }
}
const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })

const dayMonth = fmt({ day: 'numeric', month: 'long' })
const dayMonthYear = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
const month = fmt({ month: 'long' })
const weekdayDayMonth = fmt({ weekday: 'short', day: 'numeric', month: 'long' })

/** "5 – 10 July 2028", "28 July – 2 August 2028" or, across years, both dates in full. */
export function formatRange(startDate: string, endDate: string): string {
  const start = parts(startDate)
  const end = parts(endDate)
  if (start.year !== end.year) return `${dayMonthYear.format(start.date)} – ${dayMonthYear.format(end.date)}`
  if (start.month !== end.month) return `${dayMonth.format(start.date)} – ${dayMonthYear.format(end.date)}`
  return `${start.day} – ${end.day} ${month.format(end.date)} ${end.year}`
}

export function formatDayCount(dayCount: number): string {
  return `${dayCount} ${dayCount === 1 ? 'day' : 'days'}`
}

/** "5 – 10 July 2028 · 6 days" */
export function formatTripDates(startDate: string, endDate: string, dayCount: number): string {
  return `${formatRange(startDate, endDate)} · ${formatDayCount(dayCount)}`
}

/** "Wed 5 July" */
export function formatDayDate(iso: string): string {
  return weekdayDayMonth.format(parts(iso).date).replace(',', '')
}
