import { FormEvent, useEffect, useRef, useState } from 'react'
import { navigate } from '../navigate'
import {
  ApiError,
  Defect,
  DefectChanges,
  PRIORITIES,
  Priority,
  ROLE_LABELS,
  Role,
  SEVERITIES,
  Severity,
  canRate,
  getDefect,
  getSession,
  updateDefect,
} from './defects-api'
import Icon from './Icon'

type RequiredField = 'title' | 'description' | 'component'
const REQUIRED: { name: RequiredField; label: string }[] = [
  { name: 'title', label: 'Title' },
  { name: 'description', label: 'Description' },
  { name: 'component', label: 'Project / component' },
]

interface Values {
  title: string
  description: string
  component: string
  severity: Severity | ''
  priority: Priority | ''
}

const toValues = (d: Defect): Values => ({
  title: d.title,
  description: d.description,
  component: d.component,
  severity: d.severity ?? '',
  priority: d.priority ?? '',
})

export default function DefectEditPage({ id, onSaved }: { id: string; onSaved: (message: string) => void }) {
  const [defect, setDefect] = useState<Defect>()
  const [role, setRole] = useState<Role>()
  const [values, setValues] = useState<Values>()
  const [missing, setMissing] = useState<RequiredField[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<'conflict' | 'rejected' | 'network'>()
  const [loadFailed, setLoadFailed] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([getSession(), getDefect(id)]).then(
      ([session, loaded]) => {
        setRole(session.role)
        setDefect(loaded)
        setValues(toValues(loaded))
      },
      () => setLoadFailed(true),
    )
  }, [id])

  const goBack = () => {
    navigate(`/defects/${encodeURIComponent(id)}`)
  }

  if (loadFailed) {
    return (
      <div className="page">
        <div className="page-body">
          <div className="alert alert-danger form-page" role="alert">
            <Icon name="flag" />
            <div>
              <strong>We could not open this defect</strong>
              <p>The details did not load. Try again in a moment.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const ready = defect && role && values
  const rating = role ? canRate(role) : false

  const set = (name: keyof Values, value: string) => {
    setValues((v) => v && ({ ...v, [name]: value }))
    if (missing.includes(name as RequiredField) && value.trim()) {
      setMissing((m) => m.filter((n) => n !== name))
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    const empty = REQUIRED.filter((f) => !values[f.name].trim()).map((f) => f.name)
    setMissing(empty)
    setSaveError(undefined)
    if (empty.length) {
      setTimeout(() => summaryRef.current?.focus())
      return
    }

    const original = toValues(defect)
    const changes: DefectChanges = {}
    for (const { name } of REQUIRED) {
      if (values[name] !== original[name]) changes[name] = values[name]
    }
    if (rating) {
      if (values.severity !== original.severity) changes.severity = values.severity || null
      if (values.priority !== original.priority) changes.priority = values.priority || null
    }
    if (!Object.keys(changes).length) {
      goBack()
      return
    }

    setSaving(true)
    try {
      await updateDefect(id, defect.version, changes)
      onSaved(`Changes to ${id} saved`)
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? (err.status === 409 ? 'conflict' : 'rejected') : 'network',
      )
      setSaving(false)
    }
  }


  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Boards</li>
              <li>Defects</li>
              <li aria-current="page">Edit defect</li>
            </ol>
          </nav>
          <h1>Edit defect</h1>
          <p className="text-muted">
            Correct or add to the details. Changes apply to everyone who opens this defect.
          </p>
        </div>
      </div>

      <div className="page-body">
        {!ready ? (
          <div className="form-page stack" aria-busy="true">
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        ) : (
          <form className="form-page stack-lg stack" noValidate aria-label="Edit defect" onSubmit={submit}>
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
                    {saveError === 'conflict'
                      ? 'Someone else changed this defect while you were editing. Open it again to see their changes. What you typed is still in the form.'
                      : saveError === 'rejected'
                        ? 'The server rejected these changes, so the defect still shows its previous details. You may not have permission to change some of these fields. What you typed is still in the form.'
                        : 'We could not reach the server, so the defect still shows its previous details. What you typed is still in the form. Try again in a moment.'}
                  </p>
                </div>
              </div>
            )}
            <p className="text-muted">
              Editing <span className="id-mono">{defect.id}</span> as{' '}
              <span className="badge badge-primary">{ROLE_LABELS[role]}</span>
            </p>

            <div className="form-section">
              <div className="field">
                <label htmlFor="title">
                  Title <span className="req-mark">(required)</span>
                </label>
                <input
                  className={`input${missing.includes('title') ? ' is-invalid' : ''}`}
                  id="title"
                  name="title"
                  maxLength={120}
                  autoComplete="off"
                  aria-describedby="title-err"
                  value={values.title}
                  onChange={(e) => set('title', e.target.value)}
                />
                {missing.includes('title') && (
                  <div className="field-error" id="title-err">
                    Title is required. Enter a value.
                  </div>
                )}
              </div>
              <div className="field">
                <label htmlFor="description">
                  Description <span className="req-mark">(required)</span>
                </label>
                <textarea
                  className={`textarea${missing.includes('description') ? ' is-invalid' : ''}`}
                  id="description"
                  name="description"
                  rows={6}
                  aria-describedby="description-err"
                  value={values.description}
                  onChange={(e) => set('description', e.target.value)}
                />
                {missing.includes('description') && (
                  <div className="field-error" id="description-err">
                    Description is required. Enter a value.
                  </div>
                )}
              </div>
              <div className="field">
                <label htmlFor="component">
                  Project / component <span className="req-mark">(required)</span>
                </label>
                <select
                  className={`select${missing.includes('component') ? ' is-invalid' : ''}`}
                  id="component"
                  name="component"
                  aria-describedby="component-err"
                  value={values.component}
                  onChange={(e) => set('component', e.target.value)}
                >
                  <option value={defect.component}>{defect.component}</option>
                </select>
                {missing.includes('component') && (
                  <div className="field-error" id="component-err">
                    Project / component is required. Choose one.
                  </div>
                )}
              </div>
            </div>

            <div className="form-section">
              {!rating && (
                <div className="alert alert-info">
                  <Icon name="user" />
                  <div>
                    <strong>Severity and priority are locked for your role</strong>
                    <p>
                      Only a QA/Tester or Manager/Admin can change them. Ask one of them to update these if they
                      are wrong; everything else on this page you can edit.
                    </p>
                  </div>
                </div>
              )}
              <div className="grid-2 grid">
                <div className="field">
                  <label htmlFor="severity">Severity</label>
                  <select
                    className="select"
                    id="severity"
                    name="severity"
                    disabled={!rating}
                    aria-describedby="severity-hint"
                    value={values.severity}
                    onChange={(e) => set('severity', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <div className="field-hint" id="severity-hint">
                    {rating ? 'Critical, Major, Minor or Trivial.' : 'Locked. It keeps its current value when you save.'}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="priority">Priority</label>
                  <select
                    className="select"
                    id="priority"
                    name="priority"
                    disabled={!rating}
                    aria-describedby="priority-hint"
                    value={values.priority}
                    onChange={(e) => set('priority', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <div className="field-hint" id="priority-hint">
                    {rating ? 'Critical, High, Medium or Low.' : 'Locked. It keeps its current value when you save.'}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving changes…' : 'Save changes'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={goBack}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
