import type { Activity, AddActivityInput, Trip } from './trip.types'

export class TripsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'TripsApiError'
  }
}

export async function fetchTrip(id: string): Promise<Trip> {
  const res = await fetch(`/api/trips/${encodeURIComponent(id)}`)
  if (!res.ok) throw new TripsApiError(`Failed to load trip (${res.status})`, res.status)
  return (await res.json()) as Trip
}

export async function addActivity(tripId: string, input: AddActivityInput): Promise<Activity> {
  const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new TripsApiError(`Failed to add activity (${res.status})`, res.status)
  return (await res.json()) as Activity
}
