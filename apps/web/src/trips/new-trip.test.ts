import { describe, it, expect } from 'vitest'
import { canCreate, endBeforeStart, formatTripDates, toTrip } from './new-trip'

const ok = { destination: 'Lisbon', startDate: '2028-07-05', endDate: '2028-07-10' }

describe('canCreate', () => {
  it('is false when any field is empty', () => {
    expect(canCreate({ ...ok, destination: '' })).toBe(false)
    expect(canCreate({ ...ok, startDate: '' })).toBe(false)
    expect(canCreate({ ...ok, endDate: '' })).toBe(false)
    expect(canCreate({ ...ok, destination: '   ' })).toBe(false)
  })

  it('is true for a valid and a same-day range', () => {
    expect(canCreate(ok)).toBe(true)
    expect(canCreate({ ...ok, endDate: '2028-07-05' })).toBe(true)
  })

  it('is false when the end date is before the start date', () => {
    const bad = { ...ok, startDate: '2028-07-10', endDate: '2028-07-05' }
    expect(canCreate(bad)).toBe(false)
    expect(endBeforeStart(bad)).toBe(true)
  })
})

describe('endBeforeStart', () => {
  it('is false when either date is empty', () => {
    expect(endBeforeStart({ ...ok, startDate: '' })).toBe(false)
    expect(endBeforeStart({ ...ok, endDate: '' })).toBe(false)
  })
})

describe('formatTripDates and toTrip', () => {
  it('formats a range', () => {
    expect(formatTripDates('2028-07-05', '2028-07-10')).toBe('5 – 10 July 2028')
    expect(formatTripDates('2028-07-28', '2028-08-02')).toBe('28 July – 2 August 2028')
  })

  it('builds a trip with a trimmed destination and day count', () => {
    const trip = toTrip({ ...ok, destination: ' Lisbon ' })
    expect(trip.destination).toBe('Lisbon')
    expect(trip.days).toBe(6)
    expect(toTrip({ ...ok, endDate: '2028-07-05' }).days).toBe(1)
  })
})
