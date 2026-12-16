/**
 * Client for the catalog endpoints of the HR Payroll API (apps/api, `catalog` module).
 *
 * The base URL is `VITE_API_BASE_URL` (build variable) and defaults to `/api`.
 * `vite dev` and `vite preview` proxy `/api` to the API on 127.0.0.1:3000; any
 * other deployment must route `/api` to the API or set `VITE_API_BASE_URL`.
 */
export interface CatalogComponent {
  id: string
  projectId: string
  name: string
  archived: boolean
}

export interface CatalogProject {
  id: string
  name: string
  archived: boolean
  components: CatalogComponent[]
}

export interface CatalogOption {
  id: string
  name: string
  components: { id: string; name: string }[]
}

export interface FieldErrors {
  name?: string
  projectId?: string
}

export type WriteResult =
  | { ok: true }
  | { ok: false; kind: 'forbidden' }
  | { ok: false; kind: 'invalid'; errors: FieldErrors }
  | { ok: false; kind: 'failed' }

const base = () => import.meta.env.VITE_API_BASE_URL ?? '/api'

async function read<T>(path: string): Promise<T> {
  const res = await fetch(`${base()}${path}`, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  return (await res.json()) as T
}

async function write(method: 'POST' | 'PATCH', path: string, body?: unknown): Promise<WriteResult> {
  let res: Response
  try {
    res = await fetch(`${base()}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    return { ok: false, kind: 'failed' }
  }
  if (res.ok) return { ok: true }
  if (res.status === 403) return { ok: false, kind: 'forbidden' }
  if (res.status === 400 || res.status === 409) {
    const payload = (await res.json().catch(() => ({}))) as { errors?: FieldErrors }
    if (payload.errors) return { ok: false, kind: 'invalid', errors: payload.errors }
  }
  return { ok: false, kind: 'failed' }
}

export const fetchProjects = () => read<CatalogProject[]>('/projects?includeArchived=true')

export const fetchOptions = () => read<CatalogOption[]>('/catalog/options')

export const addProject = (name: string) => write('POST', '/projects', { name })

export const renameProject = (id: string, name: string) => write('PATCH', `/projects/${id}`, { name })

export const setProjectArchived = (id: string, archived: boolean) =>
  write('POST', `/projects/${id}/${archived ? 'archive' : 'restore'}`)

export const addComponent = (projectId: string, name: string) =>
  write('POST', '/components', { projectId, name })

export const updateComponent = (id: string, projectId: string, name: string) =>
  write('PATCH', `/components/${id}`, { projectId, name })

export const setComponentArchived = (id: string, archived: boolean) =>
  write('POST', `/components/${id}/${archived ? 'archive' : 'restore'}`)
