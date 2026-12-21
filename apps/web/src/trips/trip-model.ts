export const ACTIVITY_KINDS = ['Sight', 'Food', 'Transport', 'Stay', 'Flight'] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export interface Activity {
  id: string
  dayIndex: number
  time: string
  title: string
  kind: ActivityKind
  costEur: number
  done: boolean
}

export interface TripDay {
  index: number
  label: string
  date: string
  activities: Activity[]
}

export interface Trip {
  id: string
  name: string
  dates: string
  travellers: string[]
  budget: number
  days: TripDay[]
}

export type KindFilter = ActivityKind | 'all'

export function sortByTime(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => a.time.localeCompare(b.time))
}

export function filterByKind(days: TripDay[], kind: KindFilter): TripDay[] {
  if (kind === 'all') return days
  return days.map((day) => ({ ...day, activities: day.activities.filter((a) => a.kind === kind) }))
}

export function countLabel(n: number): string {
  return n === 1 ? '1 activity' : `${n} activities`
}

/** Sum of the cost of every activity; it ignores the active filter on purpose. */
export function spentOf(days: TripDay[]): number {
  return days.reduce((sum, day) => sum + day.activities.reduce((s, a) => s + a.costEur, 0), 0)
}

export function budgetShare(spent: number, budget: number): number {
  return budget > 0 ? Math.round((spent / budget) * 100) : 0
}

const eur = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export const formatEur = (n: number): string => eur.format(n)
