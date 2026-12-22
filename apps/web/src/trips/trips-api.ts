import type { TripDetail, TripSummary } from './trip.types'

export class TripNotFoundError extends Error {
  constructor() {
    super('Trip not found')
    this.name = 'TripNotFoundError'
  }
}

export async function fetchTrips(): Promise<TripSummary[]> {
  const res = await fetch('/api/trips')
  if (!res.ok) throw new Error(`Failed to load trips (${res.status})`)
  return (await res.json()) as TripSummary[]
}

export async function fetchTrip(id: string): Promise<TripDetail> {
  const res = await fetch(`/api/trips/${encodeURIComponent(id)}`)
  if (res.status === 404) throw new TripNotFoundError()
  if (!res.ok) throw new Error(`Failed to load trip (${res.status})`)
  return (await res.json()) as TripDetail
}
