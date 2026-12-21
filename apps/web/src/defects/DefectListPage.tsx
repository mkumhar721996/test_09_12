import { useCallback, useEffect, useRef, useState } from 'react'
import { navigate } from '../navigate'
import {
  FILTER_FIELDS,
  NO_FILTERS,
  PAGE_SIZE,
  PRIORITIES,
  SEVERITIES,
  STATUSES,
  UNASSIGNED,
  fetchDefectList,
  type DefectListItem,
  type FilterField,
  type Filters,
  type SortColumn,
  type SortDir,
} from './defect-list-api'

type Column = { id: SortColumn; label: string }
const COLUMNS: Column[] = [
  { id: 'id', label: 'ID' },
  { id: 'title', label: 'Title' },
  { id: 'project', label: 'Project' },
  { id: 'status', label: 'Status' },
  { id: 'severity', label: 'Severity' },
  { id: 'priority', label: 'Priority' },
  { id: 'assignee', label: 'Assignee' },
  { id: 'updatedAt', label: 'Updated' },
]

const FILTER_LABELS: Record<FilterField, string> = {
  status: 'Status',
  severity: 'Severity',
  priority: 'Priority',
  assignee: 'Assignee',
  project: 'Project',
}

const BADGE: Record<string, string> = {
  Critical: 'badge-danger',
  Major: 'badge-warning',
  Minor: 'badge-info',
  Trivial: 'badge-primary',
  Open: 'badge-primary',
  'In progress': 'badge-info',
  Resolved: 'badge-success',
  Reopened: 'badge-danger',
  Closed: 'badge-success',
}

type Load = 'loading' | 'loaded' | 'error'

const formatUpdated = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const sortLabel = (dir: SortDir) => (dir === 'asc' ? 'ascending' : 'descending')

function Badge({ value }: { value: string | null }) {
  if (!value) return <span className="not-set">Not set</span>
  return <span className={`badge ${BADGE[value] ?? 'badge-primary'}`}>{value}</span>
}

export default function DefectListPage() {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [sort, setSort] = useState<SortColumn>('updatedAt')
  const [dir, setDir] = useState<SortDir>('desc')
  const [items, setItems] = useState<DefectListItem[]>([])
  const [total, setTotal] = useState(0)
  const [load, setLoad] = useState<Load>('loading')
  const [attempt, setAttempt] = useState(0)
  const [projects, setProjects] = useState<string[]>([])
  const [loadingMore, setLoadingMore] = useState(false)

  const controller = useRef<AbortController | undefined>(undefined)
  const focusIndex = useRef<number | undefined>(undefined)
  const statusSelect = useRef<HTMLSelectElement>(null)
  const bodyRef = useRef<HTMLTableSectionElement>(null)

  const rememberProjects = useCallback((loaded: DefectListItem[]) => {
    setProjects((known) => {
      const next = new Set(known)
      for (const defect of loaded) next.add(defect.project)
      return next.size === known.length ? known : [...next].sort()
    })
  }, [])

  // Reload from the first page whenever the filters, sort or a retry change.
  useEffect(() => {
    controller.current?.abort()
    const ctl = new AbortController()
    controller.current = ctl
    setLoad((current) => (current === 'error' ? 'loading' : current))
    setLoadingMore(false)
    fetchDefectList({ filters, sort, dir, offset: 0 }, ctl.signal)
      .then((page) => {
        if (ctl.signal.aborted) return
        setItems(page.items)
        setTotal(page.total)
        rememberProjects(page.items)
        setLoad('loaded')
      })
      .catch(() => {
        if (!ctl.signal.aborted) setLoad('error')
      })
    return () => ctl.abort()
  }, [filters, sort, dir, attempt, rememberProjects])

  const loadMore = () => {
    controller.current?.abort()
    const ctl = new AbortController()
    controller.current = ctl
    setLoadingMore(true)
    const offset = items.length
    fetchDefectList({ filters, sort, dir, offset }, ctl.signal)
      .then((page) => {
        if (ctl.signal.aborted) return
        focusIndex.current = offset
        // Append only rows not already shown, so a shifted page never repeats a defect.
        setItems((shown) => {
          const seen = new Set(shown.map((d) => d.id))
          return [...shown, ...page.items.filter((d) => !seen.has(d.id))]
        })
        setTotal(page.total)
        rememberProjects(page.items)
        setLoadingMore(false)
      })
      .catch(() => {
        if (!ctl.signal.aborted) {
          setLoadingMore(false)
          setLoad('error')
        }
      })
  }

  useEffect(() => {
    if (focusIndex.current === undefined) return
    const row = bodyRef.current?.rows[focusIndex.current]
    focusIndex.current = undefined
    row?.querySelector<HTMLButtonElement>('.row-link')?.focus()
  }, [items])

  const applied = FILTER_FIELDS.some((field) => filters[field] !== '')
  const clearFilters = () => {
    setFilters(NO_FILTERS)
    statusSelect.current?.focus()
  }
  const changeFilter = (field: FilterField, value: string) => setFilters((f) => ({ ...f, [field]: value }))

  const changeSort = (column: SortColumn) => {
    if (column === sort) {
      setDir(dir === 'asc' ? 'desc' : 'asc')
    } else {
      setSort(column)
      setDir(column === 'updatedAt' ? 'desc' : 'asc')
    }
  }

  const options: Record<FilterField, string[]> = {
    status: [...STATUSES],
    severity: [...SEVERITIES],
    priority: [...PRIORITIES],
    assignee: [],
    project: filters.project && !projects.includes(filters.project) ? [...projects, filters.project] : projects,
  }
  const remaining = total - items.length

  return (
    <div className="stack">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>Boards</li>
          <li aria-current="page">Defects</li>
        </ol>
      </nav>
      <div className="page-header">
        <div className="page-title">
          <h2 className="page-title">Defects</h2>
          {load === 'loaded' && (
            <span className="count" role="status" aria-live="polite">
              {total === 0 ? '0 defects' : `Showing ${items.length} of ${total} defects`}
            </span>
          )}
        </div>
      </div>

      <section aria-label="Filters" className="toolbar">
        <div className="filters">
          {FILTER_FIELDS.map((field) => (
            <div className="field" key={field}>
              <label htmlFor={`f-${field}`}>{FILTER_LABELS[field]}</label>
              <select
                className="select"
                id={`f-${field}`}
                ref={field === 'status' ? statusSelect : undefined}
                value={filters[field]}
                onChange={(e) => changeFilter(field, e.target.value)}
              >
                <option value="">All</option>
                {field === 'assignee' && <option value={UNASSIGNED}>Unassigned</option>}
                {options[field].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {applied && (
            <button className="btn btn-ghost" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </section>

      {load === 'loading' && (
        <div aria-busy="true">
          <p className="count" role="status">
            Loading defects…
          </p>
          {Array.from({ length: 6 }, (_, i) => (
            <div className="skeleton skel-row" key={i} />
          ))}
        </div>
      )}

      {load === 'error' && (
        <div className="alert alert-danger" role="alert">
          <div className="stack stack-sm">
            <strong>We couldn't load defects</strong>
            <span>Your filters are kept. Try again in a moment.</span>
            <div>
              <button className="btn btn-secondary" type="button" onClick={() => setAttempt((n) => n + 1)}>
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {load === 'loaded' && total === 0 && (
        <div className="empty-state empty-pad">
          <h3>No defects match these filters</h3>
          <p>Defects must match every filter you chose. Remove a filter or clear them all to see the full list.</p>
          <button className="btn btn-primary" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      {load === 'loaded' && total > 0 && (
        <>
          <div className="table-wrap">
            <table className="table" aria-label="Defects, sorted by the marked column">
              <thead>
                <tr>
                  {COLUMNS.map((column) => {
                    const active = sort === column.id
                    return (
                      <th
                        key={column.id}
                        scope="col"
                        aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      >
                        <button
                          className="sort-btn"
                          type="button"
                          aria-label={`Sort by ${column.label}${active ? `, currently ${sortLabel(dir)}` : ''}`}
                          onClick={() => changeSort(column.id)}
                        >
                          {column.label}
                          <span className="sort-ind" aria-hidden="true">
                            {active ? (dir === 'asc' ? '▲' : '▼') : '↕'}
                          </span>
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody ref={bodyRef}>
                {items.map((defect) => (
                  <tr key={defect.id}>
                    <td className="id">{defect.id}</td>
                    <td className="title-cell">
                      <button
                        className="row-link"
                        type="button"
                        onClick={() => navigate(`/defects/${encodeURIComponent(defect.id)}`)}
                      >
                        {defect.title}
                      </button>
                    </td>
                    <td>{defect.project}</td>
                    <td>
                      <Badge value={defect.status} />
                    </td>
                    <td>
                      <Badge value={defect.severity} />
                    </td>
                    <td>{defect.priority ?? <span className="not-set">Not set</span>}</td>
                    <td>{defect.assignee ?? <span className="unassigned">Unassigned</span>}</td>
                    <td>{formatUpdated(defect.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="list-foot">
            {remaining > 0 ? (
              <button className="btn btn-secondary" type="button" disabled={loadingMore} onClick={loadMore}>
                Load more ({Math.min(PAGE_SIZE, remaining)} more)
              </button>
            ) : (
              total > PAGE_SIZE && 'All matching defects are shown'
            )}
          </div>
        </>
      )}
    </div>
  )
}
