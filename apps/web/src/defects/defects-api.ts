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

export interface UpdateDefectInput {
  expectedVersion: number
  title?: string
  description?: string
  component?: string
  severity?: Severity | null
  priority?: Priority | null
}

export const ROLE_LABELS: Record<Role, string> = {
  reporter: 'Reporter',
  developer: 'Developer',
  qa_tester: 'QA/Tester',
  manager_admin: 'Manager/Admin',
}

export const RATING_ROLES: Role[] = ['qa_tester', 'manager_admin']

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
  return (await response.json()) as T
}

export const getDefect = (id: string) => request<Defect>(`/defects/${encodeURIComponent(id)}`)

export const getCurrentRole = async () => (await request<{ role: Role }>('/defects/me')).role

export const updateDefect = (id: string, input: UpdateDefectInput) =>
  request<Defect>(`/defects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
