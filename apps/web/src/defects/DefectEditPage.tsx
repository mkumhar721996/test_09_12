import { FormEvent, useEffect, useRef, useState } from 'react'
import {
  Defect,
  getCurrentRole,
  getDefect,
  PRIORITIES,
  Priority,
  RATING_ROLES,
  ROLE_LABELS,
  Role,
  SEVERITIES,
  Severity,
  UpdateDefectInput,
  updateDefect,
} from './defects-api'
import Icon from './Icon'

type TextField = 'title' | 'description' | 'component'

const REQUIRED_FIELDS: { name: TextField; label: string; id: string; isSelect?: boolean }[] = [
  { name: 'title', label: 'Title', id: 'defect-title' },
  { name: 'description', label: 'Description', id: 'defect-desc' },
  { name: 'component', label: 'Project / component', id: 'defect-comp', isSelect: true },
]

const LOCKED_HINT = 'Locked. It keeps its current value when you save.'

interface Props {
  id: string
  onSaved: (defect: Defect) => void
  onCancel: () => void
}

export default function DefectEditPage({ id, onSaved, onCancel }: Props) {
  const [defect, setDefect] = useState<Defect>()
  const [role, setRole] = useState<Role>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [values, setValues] = useState({ title: '', description: '', component: '', severity: '', priority: '' })
  const [missing, setMissing] = useState<typeof REQUIRED_FIELDS>([])
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([getDefect(id), getCurrentRole()]).then(
      ([loaded, currentRole]) => {
        setDefect(loaded)
        setRole(currentRole)
        setValues({
          title: loaded.title,
          description: loaded.description,
          component: loaded.component,
          severity: loaded.severity ?? '',
          priority: loaded.priority ?? '',
        })
      },
      () => setLoadFailed(true),
    )
  }, [id])

  const canRate = role !== undefined && RATING_ROLES.includes(role)

  function change(name: keyof typeof values, value: string) {
    const next = { ...values, [name]: value }
    setValues(next)
    // Clear an error as soon as its field is filled in.
    setMissing((current) => current.filter((field) => !(field.name === name && value.trim() === '')))
  }

  function changedFields(original: Defect): UpdateDefectInput {
    const input: UpdateDefectInput = { expectedVersion: original.version }
    for (const field of REQUIRED_FIELDS) {
      if (values[field.name].trim() !== original[field.name]) input[field.name] = values[field.name].trim()
    }
    if (canRate) {
      if (values.severity !== (original.severity ?? '')) input.severity = (values.severity || null) as Severity | null
      if (values.priority !== (original.priority ?? '')) input.priority = (values.priority || null) as Priority | null
    }
    return input
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!defect) return
    const empty = REQUIRED_FIELDS.filter((field) => !values[field.name].trim())
    setMissing(empty)
    setSaveFailed(false)
    if (empty.length) {
      queueMicrotask(() => summaryRef.current?.focus())
      return
    }
    setSaving(true)
    try {
      const saved = await updateDefect(id, changedFields(defect))
      onSaved(saved)
    } catch {
      // A conflict (409) and a network failure both keep what was typed.
      setSaveFailed(true)
      setSaving(false)
    }
  }

  const missingTitle =
    missing.length === 1
      ? 'Your changes were not saved. 1 required field is empty:'
      : `Your changes were not saved. ${missing.length} required fields are empty:`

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
        {loadFailed && (
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>We could not open this defect</strong>
              <p>The details did not load. Try opening it again.</p>
            </div>
          </div>
        )}
        {!loadFailed && !defect && (
          <div className="form-page stack" aria-busy="true">
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        )}
        {defect && role && (
          <form className="form-page stack-lg stack" noValidate aria-label="Edit defect" onSubmit={submit}>
            {missing.length > 0 && (
              <div className="alert alert-danger" role="alert" tabIndex={-1} ref={summaryRef}>
                <Icon name="flag" />
                <div>
                  <strong>{missingTitle}</strong>
                  <ul className="summary-list">
                    {missing.map((field) => (
                      <li key={field.name}>
                        <a
                          href={`#${field.id}`}
                          onClick={(event) => {
                            event.preventDefault()
                            document.getElementById(field.id)?.focus()
                          }}
                        >
                          {field.label} is empty
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {saveFailed && (
              <div className="alert alert-danger" role="alert">
                <Icon name="flag" />
                <div>
                  <strong>Your changes were not saved</strong>
                  <p>
                    The defect still shows its previous details, possibly because someone else changed it or the
                    server could not be reached. What you typed is still in the form. Try again in a moment.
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
                <label htmlFor="defect-title">
                  Title <span className="req-mark">(required)</span>
                </label>
                <input
                  className={`input${missing.some((f) => f.name === 'title') ? ' is-invalid' : ''}`}
                  id="defect-title"
                  name="title"
                  maxLength={120}
                  autoComplete="off"
                  aria-invalid={missing.some((f) => f.name === 'title') || undefined}
                  aria-describedby="defect-title-err"
                  value={values.title}
                  onChange={(e) => change('title', e.target.value)}
                />
                <FieldError field={REQUIRED_FIELDS[0]} missing={missing} />
              </div>
              <div className="field">
                <label htmlFor="defect-desc">
                  Description <span className="req-mark">(required)</span>
                </label>
                <textarea
                  className={`textarea${missing.some((f) => f.name === 'description') ? ' is-invalid' : ''}`}
                  id="defect-desc"
                  name="description"
                  rows={6}
                  aria-invalid={missing.some((f) => f.name === 'description') || undefined}
                  aria-describedby="defect-desc-err"
                  value={values.description}
                  onChange={(e) => change('description', e.target.value)}
                />
                <FieldError field={REQUIRED_FIELDS[1]} missing={missing} />
              </div>
              <div className="field">
                <label htmlFor="defect-comp">
                  Project / component <span className="req-mark">(required)</span>
                </label>
                <select
                  className={`select${missing.some((f) => f.name === 'component') ? ' is-invalid' : ''}`}
                  id="defect-comp"
                  name="component"
                  aria-invalid={missing.some((f) => f.name === 'component') || undefined}
                  aria-describedby="defect-comp-err"
                  value={values.component}
                  onChange={(e) => change('component', e.target.value)}
                >
                  <option value={defect.component}>{defect.component}</option>
                </select>
                <FieldError field={REQUIRED_FIELDS[2]} missing={missing} />
              </div>
            </div>

            <div className="form-section">
              {!canRate && (
                <div className="alert alert-info">
                  <Icon name="user" />
                  <div>
                    <strong>Severity and priority are locked for your role</strong>
                    <p>
                      Only a QA/Tester or Manager/Admin can change them. Ask one of them to update these if they are
                      wrong; everything else on this page you can edit.
                    </p>
                  </div>
                </div>
              )}
              <div className="grid-2 grid">
                <div className="field">
                  <label htmlFor="defect-sev">Severity</label>
                  <select
                    className="select"
                    id="defect-sev"
                    name="severity"
                    disabled={!canRate}
                    aria-describedby={canRate ? undefined : 'defect-sev-hint'}
                    value={values.severity}
                    onChange={(e) => change('severity', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {SEVERITIES.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  {!canRate && (
                    <div className="field-hint" id="defect-sev-hint">
                      {LOCKED_HINT}
                    </div>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="defect-pri">Priority</label>
                  <select
                    className="select"
                    id="defect-pri"
                    name="priority"
                    disabled={!canRate}
                    aria-describedby={canRate ? undefined : 'defect-pri-hint'}
                    value={values.priority}
                    onChange={(e) => change('priority', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {PRIORITIES.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  {!canRate && (
                    <div className="field-hint" id="defect-pri-hint">
                      {LOCKED_HINT}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving changes…' : 'Save changes'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onCancel}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function FieldError({ field, missing }: { field: (typeof REQUIRED_FIELDS)[number]; missing: typeof REQUIRED_FIELDS }) {
  const isMissing = missing.some((f) => f.name === field.name)
  return (
    <div className="field-error" id={`${field.id}-err`} hidden={!isMissing}>
      {isMissing && `${field.label} is required. ${field.isSelect ? 'Choose one.' : 'Enter a value.'}`}
    </div>
  )
}
