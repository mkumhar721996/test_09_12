import type { Activity, AddActivityInput, Trip } from './types'

async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  return (await res.json()) as T
}

export async function getTrip(id: string, signal?: AbortSignal): Promise<Trip> {
  return parse<Trip>(await fetch(`/api/trips/${encodeURIComponent(id)}`, { signal }))
}

export async function addActivity(id: string, input: AddActivityInput): Promise<Activity> {
  return parse<Activity>(
    await fetch(`/api/trips/${encodeURIComponent(id)}/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}
