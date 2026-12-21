import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { AttachmentsCard } from '../attachments/AttachmentsCard'
import {
  ApiError,
  Defect,
  DefectChanges,
  PRIORITIES,
  Priority,
  Role,
  SEVERITIES,
  Severity,
  canRate,
  getConflictLatest,
  getDefect,
  getSession,
  updateDefect,
} from './defects-api'
import Icon from './Icon'

type Mode = 'view' | 'edit'
type FieldName = 'title' | 'description' | 'component'
type SaveError = 'rejected' | 'network'

interface Values {
  title: string
  description: string
  component: string
  severity: Severity | ''
  priority: Priority | ''
}

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; defect: Defect; role: Role }
  | { status: 'not-found' }
  | { status: 'error' }

const REQUIRED: { name: FieldName; label: string }[] = [
  { name: 'title', label: 'Title' },
  { name: 'description', label: 'Description' },
  { name: 'component', label: 'Component' },
]

const FIELD_LABELS: Record<keyof Values, string> = {
  title: 'Title',
  description: 'Description',
  component: 'Component',
  severity: 'Severity',
  priority: 'Priority',
}

const SEVERITY_BADGE: Record<Severity, string> = {
  Critical: 'badge-danger',
  Major: 'badge-warning',
  Minor: 'badge-primary',
  Trivial: '',
}
const PRIORITY_BADGE: Record<Priority, string> = {
  Critical: 'badge-danger',
  High: 'badge-warning',
  Medium: 'badge-primary',
  Low: '',
}

const TOAST_MS = 4000
const LOCK_HINT = 'Only Testers, Project Managers and Admins can change this.'

const toValues = (d: Defect): Values => ({
  title: d.title,
  description: d.description,
  component: d.component ?? '',
  severity: d.severity ?? '',
  priority: d.priority ?? '',
})

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Drops a trailing `/edit` so the address matches the view the page is back in. */
function leaveEditAddress() {
  const path = window.location.pathname
  if (path.endsWith('/edit')) window.history.replaceState(null, '', path.slice(0, -'/edit'.length))
}

function Breadcrumb({ project, id }: { project?: string; id: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb">
        <li>Boards</li>
        {project && <li>{project}</li>}
        <li aria-current="page">{id}</li>
      </ol>
    </nav>
  )
}

function NotSet() {
  return <span className="not-set">Not set</span>
}

function SeverityBadge({ value }: { value: Severity | null }) {
  return value ? <span className={`badge ${SEVERITY_BADGE[value]}`}>{value}</span> : <NotSet />
}

function PriorityBadge({ value }: { value: Priority | null }) {
  return value ? (
    <span className={`badge ${PRIORITY_BADGE[value]}`}>
      <Icon name="flag" />
      {value}
    </span>
  ) : (
    <NotSet />
  )
}

const shown = (value: string) => value || 'Not set'

export default function DefectDetailPage({ id, initialMode = 'view' }: { id: string; initialMode?: Mode }) {
  return <DefectDetail key={id} id={id} initialMode={initialMode} />
}

function DefectDetail({ id, initialMode }: { id: string; initialMode: Mode }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [mode, setMode] = useState<Mode>(initialMode)
  const [values, setValues] = useState<Values>()
  const [missing, setMissing] = useState<FieldName[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<SaveError>()
  const [conflict, setConflict] = useState<{ latest?: Defect }>()
  const [toast, setToast] = useState<string>()
  const summaryRef = useRef<HTMLDivElement>(null)
  const conflictRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    Promise.all([getSession(), getDefect(id)]).then(
      ([session, defect]) => {
        if (cancelled) return
        setValues(toValues(defect))
        setState({ status: 'loaded', defect, role: session.role })
      },
      (err) => !cancelled && setState({ status: err instanceof ApiError && err.status === 404 ? 'not-found' : 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (mode === 'edit') titleRef.current?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      editButtonRef.current?.focus()
    }
  }, [mode, state.status])

  useEffect(() => {
    if (conflict) conflictRef.current?.focus()
  }, [conflict])

  const leaveEdit = useCallback((defect: Defect) => {
    setValues(toValues(defect))
    setMissing([])
    setSaveError(undefined)
    setConflict(undefined)
    returnFocus.current = true
    leaveEditAddress()
    setMode('view')
  }, [])

  if (state.status === 'loading') {
    return (
      <div className="page" aria-busy="true">
        <div className="stack">
          <span className="skeleton" />
          <span className="skeleton title-skeleton" />
          <div className="details">
            <div className="stack">
              <span className="skeleton block-skeleton" />
              <span className="skeleton block-skeleton" />
            </div>
            <span className="skeleton block-skeleton" />
          </div>
          <p className="text-muted text-sm" role="status">
            Loading defect {id}…
          </p>
        </div>
      </div>
    )
  }

  if (state.status === 'not-found') {
    return (
      <div className="page">
        <div className="page-header">
          <Breadcrumb id={id} />
        </div>
        <div className="page-body">
          <div className="empty-state">
            <h1 className="text-xl">Defect not found</h1>
            <p>No defect has the id {id}. Check the link and try again.</p>
          </div>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="page">
        <div className="page-body">
          <div className="empty-state">
            <h1 className="text-xl">We couldn&apos;t load {id}</h1>
            <p>The connection dropped before the defect arrived. Your other defects are not affected.</p>
            <button type="button" className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const { defect, role } = state
  const rating = canRate(role)
  const current = values ?? toValues(defect)
  const editing = mode === 'edit'

  const set = (name: keyof Values, value: string) => {
    setValues((v) => ({ ...(v ?? toValues(defect)), [name]: value }))
    if (missing.includes(name as FieldName) && value.trim()) setMissing((m) => m.filter((n) => n !== name))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    const empty = REQUIRED.filter((f) => !current[f.name].trim()).map((f) => f.name)
    setMissing(empty)
    setSaveError(undefined)
    if (empty.length) {
      setTimeout(() => summaryRef.current?.focus())
      return
    }

    const original = toValues(defect)
    const changes: DefectChanges = {}
    for (const { name } of REQUIRED) {
      if (current[name] !== original[name]) changes[name] = current[name]
    }
    if (rating) {
      if (current.severity !== original.severity) changes.severity = current.severity || null
      if (current.priority !== original.priority) changes.priority = current.priority || null
    }
    if (!Object.keys(changes).length) {
      leaveEdit(defect)
      return
    }

    setSaving(true)
    try {
      const saved = await updateDefect(id, defect.version, changes)
      setState({ status: 'loaded', defect: saved, role })
      leaveEdit(saved)
      setToast('Changes saved')
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Show what the other person saved next to the draft; the banner still works without it.
        const latest = await getConflictLatest(id).catch(() => undefined)
        setConflict({ latest })
      } else {
        setSaveError(err instanceof ApiError ? 'rejected' : 'network')
      }
    } finally {
      setSaving(false)
    }
  }

  const reload = async () => {
    try {
      const latest = await getDefect(id)
      setState({ status: 'loaded', defect: latest, role })
      leaveEdit(latest)
      setToast('Showing the latest saved version. Re-apply your edit if you still need it.')
    } catch {
      setSaveError('network')
    }
  }

  const keepEditing = () => titleRef.current?.focus()

  const conflictRows = (latest: Defect) => {
    const original = toValues(defect)
    const theirs = toValues(latest)
    const names = (Object.keys(FIELD_LABELS) as (keyof Values)[]).filter(
      (n) => current[n] !== original[n] && (n === 'severity' || n === 'priority' ? rating : true),
    )
    const both = names.filter((n) => theirs[n] !== original[n])
    return { both: both.length > 0, rows: (both.length ? both : names).map((n) => ({ n, mine: current[n], theirs: theirs[n] })) }
  }

  const compare = conflict?.latest ? conflictRows(conflict.latest) : undefined

  return (
    <div className="page">
      <div className="page-header">
        <Breadcrumb project={defect.project} id={defect.id} />
        <h1 className="page-title">
          <span className="id-mono text-muted">{defect.id}</span>{' '}
          <span className="title-h">{editing ? 'Edit defect' : defect.title}</span>
        </h1>
        <div className="page-actions">
          {editing ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => leaveEdit(defect)}>
                Cancel
              </button>
              <button type="submit" form="defect-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving changes…' : 'Save changes'}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" ref={editButtonRef} onClick={() => setMode('edit')}>
              Edit defect
            </button>
          )}
        </div>
      </div>

      <div className="page-body stack">
        {conflict && (
          <div className="alert alert-warning" role="alert" tabIndex={-1} ref={conflictRef}>
            <Icon name="flag" />
            <div className="alert-body">
              <strong>Someone saved changes to this defect while you were editing</strong>
              <p>Your changes were not saved, so nothing was overwritten. Reload the latest version, then re-apply your edit.</p>
              {compare && compare.rows.length > 0 && conflict.latest && (
                <div className="cmp-wrap">
                  <table className="cmp">
                    <caption className="text-muted text-sm">
                      {compare.both ? 'Fields you both changed' : 'Fields you changed'}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Field</th>
                        <th scope="col">Your edit</th>
                        <th scope="col">Latest saved (v{conflict.latest.version})</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compare.rows.map((r) => (
                        <tr key={r.n}>
                          <th scope="row">{FIELD_LABELS[r.n]}</th>
                          <td>{shown(r.mine)}</td>
                          <td>{shown(r.theirs)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="cluster">
                <button type="button" className="btn btn-primary" onClick={() => void reload()}>
                  Reload latest version
                </button>
                <button type="button" className="btn btn-secondary" onClick={keepEditing}>
                  Keep editing
                </button>
              </div>
            </div>
          </div>
        )}

        {missing.length > 0 && (
          <div className="alert alert-danger" role="alert" tabIndex={-1} ref={summaryRef}>
            <Icon name="flag" />
            <div>
              <strong>
                {missing.length === 1
                  ? 'Your changes were not saved. 1 required field is empty:'
                  : `Your changes were not saved. ${missing.length} required fields are empty:`}
              </strong>
              <ul className="summary-list">
                {REQUIRED.filter((f) => missing.includes(f.name)).map((f) => (
                  <li key={f.name}>
                    <a
                      href={`#${f.name}`}
                      onClick={(e) => {
                        e.preventDefault()
                        document.getElementById(f.name)?.focus()
                      }}
                    >
                      {f.label} is empty
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {saveError && (
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>Your changes were not saved</strong>
              <p>
                {saveError === 'rejected'
                  ? 'The server rejected these changes, so the defect still shows its previous details. You may not have permission to change some of these fields. What you typed is still in the form.'
                  : 'We could not reach the server, so the defect still shows its previous details. What you typed is still in the form. Try again in a moment.'}
              </p>
            </div>
          </div>
        )}

        <form id="defect-form" className="details" noValidate aria-label="Defect details" onSubmit={submit}>
          <div className="stack">
            {editing ? (
              <div className="card stack">
                <div className="field">
                  <label htmlFor="title">Title</label>
                  <input
                    className={`input${missing.includes('title') ? ' is-invalid' : ''}`}
                    id="title"
                    name="title"
                    maxLength={120}
                    autoComplete="off"
                    ref={titleRef}
                    aria-describedby="title-err"
                    value={current.title}
                    onChange={(e) => set('title', e.target.value)}
                  />
                  {missing.includes('title') && (
                    <div className="field-error" id="title-err">
                      Enter a title so people can find this defect.
                    </div>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="description">Description</label>
                  <textarea
                    className={`textarea${missing.includes('description') ? ' is-invalid' : ''}`}
                    id="description"
                    name="description"
                    rows={6}
                    aria-describedby="description-err"
                    value={current.description}
                    onChange={(e) => set('description', e.target.value)}
                  />
                  {missing.includes('description') && (
                    <div className="field-error" id="description-err">
                      Describe the defect so someone can reproduce it.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <section className="card stack" aria-labelledby="description-h">
                <h2 className="h2" id="description-h">
                  Description
                </h2>
                <p className="prose">{defect.description}</p>
              </section>
            )}
            <AttachmentsCard defectId={defect.id} canEdit />
          </div>

          {editing ? (
            <section className="card stack" aria-label="Fields">
              <div className="field">
                <label htmlFor="component">Component</label>
                <input
                  className={`input${missing.includes('component') ? ' is-invalid' : ''}`}
                  id="component"
                  name="component"
                  maxLength={80}
                  autoComplete="off"
                  aria-describedby="component-err"
                  value={current.component}
                  onChange={(e) => set('component', e.target.value)}
                />
                {missing.includes('component') && (
                  <div className="field-error" id="component-err">
                    Enter the component this defect belongs to.
                  </div>
                )}
              </div>
              <div className="field">
                <label htmlFor="severity">Severity</label>
                <select
                  className="select"
                  id="severity"
                  name="severity"
                  disabled={!rating}
                  aria-describedby={rating ? undefined : 'severity-hint'}
                  value={current.severity}
                  onChange={(e) => set('severity', e.target.value)}
                >
                  <option value="">Not set</option>
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {!rating && (
                  <span className="field-hint" id="severity-hint">
                    {LOCK_HINT}
                  </span>
                )}
              </div>
              <div className="field">
                <label htmlFor="priority">Priority</label>
                <select
                  className="select"
                  id="priority"
                  name="priority"
                  disabled={!rating}
                  aria-describedby={rating ? undefined : 'priority-hint'}
                  value={current.priority}
                  onChange={(e) => set('priority', e.target.value)}
                >
                  <option value="">Not set</option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                {!rating && (
                  <span className="field-hint" id="priority-hint">
                    {LOCK_HINT}
                  </span>
                )}
              </div>
              <dl className="props">
                <dt>Version</dt>
                <dd>v{defect.version}</dd>
              </dl>
            </section>
          ) : (
            <section className="card stack" aria-labelledby="facts-h">
              <h2 className="h2" id="facts-h">
                Details
              </h2>
              <dl className="props">
                <dt>Component</dt>
                <dd>
                  {defect.component ? (
                    <>
                      <Icon name="tag" /> {defect.component}
                    </>
                  ) : (
                    <NotSet />
                  )}
                </dd>
                <dt>Severity</dt>
                <dd>
                  <SeverityBadge value={defect.severity} />
                  {!rating && <div className="text-muted text-sm">Set by a Tester, Project Manager or Admin. You can view it but not change it.</div>}
                </dd>
                <dt>Priority</dt>
                <dd>
                  <PriorityBadge value={defect.priority} />
                  {!rating && <div className="text-muted text-sm">Set by a Tester, Project Manager or Admin. You can view it but not change it.</div>}
                </dd>
                <dt>Reporter</dt>
                <dd>{defect.reporter}</dd>
                <dt>Created</dt>
                <dd>{formatDate(defect.reportedAt)}</dd>
                <dt>Version</dt>
                <dd>v{defect.version}</dd>
              </dl>
            </section>
          )}
        </form>
      </div>

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
