import { PRIORITIES, SEVERITIES } from './defects-api'

export { PRIORITIES, SEVERITIES }
/** Placeholder status values; the lifecycle epic owns the real ones. */
export const STATUSES = ['Open', 'In progress', 'Resolved', 'Reopened', 'Closed'] as const
/** Assignee filter value that selects defects with no assignee. */
export const UNASSIGNED = 'unassigned'
export const PAGE_SIZE = 25

export const FILTER_FIELDS = ['status', 'severity', 'priority', 'assignee', 'project'] as const
export type FilterField = (typeof FILTER_FIELDS)[number]
export type Filters = Record<FilterField, string>
export const NO_FILTERS: Filters = { status: '', severity: '', priority: '', assignee: '', project: '' }

export const SORT_COLUMNS = ['id', 'title', 'project', 'status', 'severity', 'priority', 'assignee', 'updatedAt'] as const
export type SortColumn = (typeof SORT_COLUMNS)[number]
export type SortDir = 'asc' | 'desc'

export interface DefectListItem {
  id: string
  title: string
  project: string
  status: string
  severity: string | null
  priority: string | null
  assignee: string | null
  updatedAt: string
}

export interface DefectListParams {
  filters: Filters
  sort: SortColumn
  dir: SortDir
  offset: number
}

export interface DefectListResult {
  items: DefectListItem[]
  total: number
}

export async function fetchDefectList(params: DefectListParams, signal?: AbortSignal): Promise<DefectListResult> {
  const query = new URLSearchParams()
  for (const field of FILTER_FIELDS) {
    if (params.filters[field]) query.set(field, params.filters[field])
  }
  query.set('sort', params.sort)
  query.set('dir', params.dir)
  query.set('offset', String(params.offset))
  const res = await fetch(`/api/defects?${query.toString()}`, { signal })
  if (!res.ok) throw new Error(`Request failed with ${res.status}`)
  return (await res.json()) as DefectListResult
}
