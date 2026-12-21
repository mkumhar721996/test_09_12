import { describe, expect, it } from 'vitest'
import { budgetShare, countLabel, filterByKind, formatEur, sortByTime, spentOf, TripDay } from './trip-model'

const act = (id: string, time: string, kind: TripDay['activities'][number]['kind'], costEur = 0) => ({
  id,
  dayIndex: 0,
  time,
  title: id,
  kind,
  costEur,
  done: false,
})
const days: TripDay[] = [
  { index: 0, label: 'Day 1', date: 'Tue 12 May', activities: [act('a', '16:00', 'Sight', 22), act('b', '10:00', 'Food', 48)] },
  { index: 1, label: 'Day 2', date: 'Wed 13 May', activities: [act('c', '08:00', 'Stay', 31), act('d', '09:00', 'Flight', 35)] },
]

describe('trip-model', () => {
  it('sorts by time, earliest first, without changing the input (AC 33)', () => {
    const input = days[0].activities
    expect(sortByTime(input).map((a) => a.id)).toEqual(['b', 'a'])
    expect(input.map((a) => a.id)).toEqual(['a', 'b'])
  })

  it('filters by kind and keeps every day (AC 3, 4, 24, 25)', () => {
    expect(filterByKind(days, 'Sight').map((d) => d.activities.map((a) => a.id))).toEqual([['a'], []])
    expect(filterByKind(days, 'Flight').map((d) => d.activities.map((a) => a.id))).toEqual([[], ['d']])
    expect(filterByKind(days, 'all')).toEqual(days)
  })

  it('words the count in singular and plural (AC 5, 6)', () => {
    expect(countLabel(1)).toBe('1 activity')
    expect(countLabel(9)).toBe('9 activities')
  })

  it('sums the cost of every activity (AC 27)', () => {
    expect(spentOf(days)).toBe(136)
  })

  it('rounds the budget share to a whole percent (AC 37)', () => {
    expect(budgetShare(136, 1850)).toBe(7)
    expect(budgetShare(10, 0)).toBe(0)
  })

  it('formats euros without decimals (AC 26, 27)', () => {
    expect(formatEur(136)).toBe('€136')
    expect(formatEur(1850)).toBe('€1,850')
  })
})
