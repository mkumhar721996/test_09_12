export type Role = 'reporter' | 'developer' | 'qa_tester' | 'manager_admin'
export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const
export type Severity = (typeof SEVERITIES)[number]
export type Priority = (typeof PRIORITIES)[number]

export interface Defect {
  id: string
  title: string
  description: string
  component: string
  severity: Severity | null
  priority: Priority | null
  reporter: string
  reportedAt: string
  version: number
}

export type DefectChanges = Partial<Pick<Defect, 'title' | 'description' | 'component' | 'severity' | 'priority'>>

export const ROLE_LABELS: Record<Role, string> = {
  reporter: 'Reporter',
  developer: 'Developer',
  qa_tester: 'QA/Tester',
  manager_admin: 'Manager/Admin',
}

/** Mirrors the API rule: only these roles may change severity and priority. */
export const canRate = (role: Role) => role === 'qa_tester' || role === 'manager_admin'

const BASE = '/api/defects'

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`)
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as T
}

export interface DefectListItem {
  id: string
  title: string
  description: string
  status?: string
}

export interface DefectListQuery {
  q?: string
  status?: string
}

export function listDefects(query: DefectListQuery, signal?: AbortSignal): Promise<DefectListItem[]> {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  if (query.q?.trim()) params.set('q', query.q.trim())
  const qs = params.toString()
  return request<DefectListItem[]>(qs ? `${BASE}?${qs}` : BASE, { signal })
}

export const getSession = () => request<{ role: Role }>(`${BASE}/session`)

export const getDefect = (id: string) => request<Defect>(`${BASE}/${encodeURIComponent(id)}`)

export const updateDefect = (id: string, expectedVersion: number, changes: DefectChanges) =>
  request<Defect>(`${BASE}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expectedVersion, ...changes }),
  })
