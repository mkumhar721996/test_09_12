import { Activity, ActivityKind, Trip } from './trip-model'

const BASE = '/api/trips'

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`)
  }
}

export interface NewActivityInput {
  dayIndex: number
  title: string
  time: string
  kind: ActivityKind
}

// A non-2xx response throws ApiError; a network failure rejects from fetch itself.
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as T
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const getTrip = (id: string) => request<Trip>(`${BASE}/${encodeURIComponent(id)}`)

export const addActivity = (id: string, input: NewActivityInput) =>
  request<Activity>(`${BASE}/${encodeURIComponent(id)}/activities`, json('POST', input))

export const setActivityDone = (id: string, activityId: string, done: boolean) =>
  request<Activity>(
    `${BASE}/${encodeURIComponent(id)}/activities/${encodeURIComponent(activityId)}`,
    json('PATCH', { done }),
  )
