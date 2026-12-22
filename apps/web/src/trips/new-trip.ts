export interface NewTripValues {
  destination: string
  startDate: string // 'YYYY-MM-DD'
  endDate: string // 'YYYY-MM-DD'
}

export interface Trip extends NewTripValues {
  id: string
  days: number
}

const DAY_MS = 86_400_000

// ISO dates compare correctly as strings and carry no time zone.
export function endBeforeStart(v: NewTripValues): boolean {
  return Boolean(v.startDate && v.endDate && v.endDate < v.startDate)
}

export function canCreate(v: NewTripValues): boolean {
  return Boolean(v.destination.trim() && v.startDate && v.endDate) && !endBeforeStart(v)
}

function utc(date: string): Date {
  return new Date(`${date}T00:00:00Z`)
}

function part(date: string, options: Intl.DateTimeFormatOptions): string {
  return utc(date).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}

export function formatTripDates(startDate: string, endDate: string): string {
  const a = utc(startDate)
  const b = utc(endDate)
  const end = part(endDate, { day: 'numeric', month: 'long', year: 'numeric' })
  const sameMonth = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()
  const start = sameMonth ? String(a.getUTCDate()) : part(startDate, { day: 'numeric', month: 'long' })
  return `${start} – ${end}`
}

export function toTrip(v: NewTripValues): Trip {
  const days = Math.round((utc(v.endDate).getTime() - utc(v.startDate).getTime()) / DAY_MS) + 1
  return {
    id: crypto.randomUUID(),
    destination: v.destination.trim(),
    startDate: v.startDate,
    endDate: v.endDate,
    days,
  }
}
