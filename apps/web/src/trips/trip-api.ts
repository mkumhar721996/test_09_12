import type { Activity, NewActivityInput, Trip } from './trip.types'

export async function fetchTrip(id: string): Promise<Trip> {
  const res = await fetch(`/api/trips/${encodeURIComponent(id)}`)
  if (!res.ok) throw new Error(`Failed to load trip (${res.status})`)
  return (await res.json()) as Trip
}

export async function addActivity(tripId: string, input: NewActivityInput): Promise<Activity> {
  const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/activities`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(`Failed to add activity (${res.status})`)
  return (await res.json()) as Activity
}
