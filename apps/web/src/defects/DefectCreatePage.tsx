import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import iconsUrl from '../../design/icons.svg'
import { DefectValidationError, createDefect, fetchOptions } from './defect-api'
import { PRIORITIES, SEVERITIES } from './defect.types'
import type { DefectOptions } from './defect.types'

type RequiredKey = 'title' | 'description' | 'component'

const REQUIRED_FIELDS: { key: RequiredKey; label: string; verb: string }[] = [
  { key: 'title', label: 'Title', verb: 'Enter a value.' },
  { key: 'description', label: 'Description', verb: 'Enter a value.' },
  { key: 'component', label: 'Project / component', verb: 'Choose one.' },
]

type OptionsState = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; options: DefectOptions }

interface FormValues {
  title: string
  description: string
  // The select's value: a JSON [project, component] pair, or '' when nothing is chosen.
  target: string
  severity: string
  priority: string
}

const EMPTY: FormValues = { title: '', description: '', target: '', severity: '', priority: '' }

function Required() {
  return <span className="req-mark">(required)</span>
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  return (
    <div className="field-error" id={id} hidden={!message}>
      {message}
    </div>
  )
}

export default function DefectCreatePage({
  navigate = (path: string) => window.location.assign(path),
}: {
  navigate?: (path: string) => void
}) {
  const [optionsState, setOptionsState] = useState<OptionsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [values, setValues] = useState<FormValues>(EMPTY)
  const [flagged, setFlagged] = useState<RequiredKey[]>([])
  const [saving, setSaving] = useState(false)
  const [failedSubmits, setFailedSubmits] = useState(0)
  const [saveFailed, setSaveFailed] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)
  const fieldRefs = useRef<Record<RequiredKey, HTMLElement | null>>({ title: null, description: null, component: null })

  useEffect(() => {
    let cancelled = false
    setOptionsState({ status: 'loading' })
    fetchOptions().then(
      (options) => !cancelled && setOptionsState({ status: 'loaded', options }),
      () => !cancelled && setOptionsState({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  // The summary takes focus when a failed submit flags fields, so it is read out first.
  useEffect(() => {
    if (failedSubmits > 0) summaryRef.current?.focus()
  }, [failedSubmits])

  const valueOf = (key: RequiredKey) => (key === 'component' ? values.target : values[key])

  function change(field: keyof FormValues, value: string) {
    setValues((v) => ({ ...v, [field]: value }))
    const key: RequiredKey = field === 'target' ? 'component' : (field as RequiredKey)
    if (value.trim()) setFlagged((f) => f.filter((k) => k !== key))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaveFailed(false)
    const empty = REQUIRED_FIELDS.filter(({ key }) => !valueOf(key).trim()).map(({ key }) => key)
    setFlagged(empty)
    if (empty.length > 0) {
      setFailedSubmits((n) => n + 1)
      return
    }

    const [project, component] = JSON.parse(values.target) as [string, string]
    setSaving(true)
    try {
      const defect = await createDefect({
        title: values.title.trim(),
        description: values.description.trim(),
        project,
        component,
        severity: values.severity || null,
        priority: values.priority || null,
      })
      navigate(`/defects/${encodeURIComponent(defect.id)}`)
    } catch (error) {
      if (error instanceof DefectValidationError) {
        setFlagged(REQUIRED_FIELDS.filter(({ key }) => error.fieldErrors[key]).map(({ key }) => key))
        setFailedSubmits((n) => n + 1)
      } else {
        setSaveFailed(true)
      }
      setSaving(false)
    }
  }

  const flaggedFields = REQUIRED_FIELDS.filter(({ key }) => flagged.includes(key))
  const messageOf = (key: RequiredKey) => {
    const field = flaggedFields.find((f) => f.key === key)
    return field ? `${field.label} is required. ${field.verb}` : null
  }
  const attrsOf = (key: RequiredKey, hint?: string) => ({
    id: `defect-${key}`,
    ref: (el: HTMLElement | null) => {
      fieldRefs.current[key] = el
    },
    'aria-invalid': flagged.includes(key) || undefined,
    'aria-describedby': [hint, `defect-${key}-err`].filter(Boolean).join(' '),
  })

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Boards</li>
              <li aria-current="page">Report a defect</li>
            </ol>
          </nav>
          <h1>Report a defect</h1>
          <p className="text-muted">
            Describe what went wrong so someone else can reproduce it. Fields marked required must be filled in.
          </p>
        </div>
      </div>
      <div className="page-body">
        {optionsState.status === 'loading' && (
          <div className="form-page stack-lg stack" aria-busy="true">
            <div className="skeleton" style={{ height: 'var(--control-height-md)' }} />
            <div className="skeleton" style={{ height: 'var(--section-gap)' }} />
            <div className="skeleton" style={{ height: 'var(--control-height-md)' }} />
          </div>
        )}
        {optionsState.status === 'error' && (
          <div className="alert alert-danger" role="alert">
            <p>We could not load the projects and components. Check your connection and try again.</p>
            <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        )}
        {optionsState.status === 'loaded' && optionsState.options.projects.length === 0 && (
          <div className="empty-state">
            <p>No projects or components exist yet. Ask a Manager or Admin to add one.</p>
          </div>
        )}
        {optionsState.status === 'loaded' && optionsState.options.projects.length > 0 && (
          <form className="form-page stack-lg stack" noValidate aria-label="New defect" onSubmit={submit}>
            <div className="alert alert-danger" role="alert" tabIndex={-1} ref={summaryRef} hidden={flaggedFields.length === 0}>
              <svg className="icon" aria-hidden="true">
                <use href={`${iconsUrl}#i-flag`} />
              </svg>
              <div>
                <strong>
                  The defect was not created. {flaggedFields.length} required{' '}
                  {flaggedFields.length === 1 ? 'field is' : 'fields are'} empty:
                </strong>
                <ul className="summary-list">
                  {flaggedFields.map(({ key, label }) => (
                    <li key={key}>
                      <a
                        href={`#defect-${key}`}
                        onClick={(e) => {
                          e.preventDefault()
                          fieldRefs.current[key]?.focus()
                        }}
                      >
                        {label} is empty
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {saveFailed && (
              <div className="alert alert-danger" role="alert">
                <strong>The defect was not saved</strong>
                <p>Your input is still here. Check your connection and try again.</p>
              </div>
            )}

            <div className="form-section">
              <div className="field">
                <label htmlFor="defect-title">
                  Title <Required />
                </label>
                <input
                  {...attrsOf('title', 'defect-title-hint')}
                  className={`input${flagged.includes('title') ? ' is-invalid' : ''}`}
                  name="title"
                  maxLength={120}
                  autoComplete="off"
                  value={values.title}
                  onChange={(e) => change('title', e.target.value)}
                />
                <div className="field-hint" id="defect-title-hint">
                  One line that names the problem.
                </div>
                <FieldError id="defect-title-err" message={messageOf('title')} />
              </div>
              <div className="field">
                <label htmlFor="defect-description">
                  Description <Required />
                </label>
                <textarea
                  {...attrsOf('description', 'defect-description-hint')}
                  className={`textarea${flagged.includes('description') ? ' is-invalid' : ''}`}
                  name="description"
                  rows={6}
                  value={values.description}
                  onChange={(e) => change('description', e.target.value)}
                />
                <div className="field-hint" id="defect-description-hint">
                  Steps to reproduce, what you expected and what happened instead.
                </div>
                <FieldError id="defect-description-err" message={messageOf('description')} />
              </div>
              <div className="field">
                <label htmlFor="defect-component">
                  Project / component <Required />
                </label>
                <select
                  {...attrsOf('component')}
                  className={`select${flagged.includes('component') ? ' is-invalid' : ''}`}
                  name="component"
                  value={values.target}
                  onChange={(e) => change('target', e.target.value)}
                >
                  <option value="">Choose a project and component</option>
                  {optionsState.options.projects.map((project) => (
                    <optgroup key={project.name} label={project.name}>
                      {project.components.map((component) => (
                        <option key={component} value={JSON.stringify([project.name, component])}>
                          {component}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <FieldError id="defect-component-err" message={messageOf('component')} />
              </div>
            </div>

            <div className="form-section">
              <div className="grid-2 grid">
                <div className="field">
                  <label htmlFor="defect-severity">Severity</label>
                  <select
                    id="defect-severity"
                    className="select"
                    name="severity"
                    aria-describedby="defect-severity-hint"
                    value={values.severity}
                    onChange={(e) => change('severity', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {SEVERITIES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <div className="field-hint" id="defect-severity-hint">
                    Your suggestion for how badly it hurts. Triage may change it.
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="defect-priority">Priority</label>
                  <select
                    id="defect-priority"
                    className="select"
                    name="priority"
                    aria-describedby="defect-priority-hint"
                    value={values.priority}
                    onChange={(e) => change('priority', e.target.value)}
                  >
                    <option value="">Not set</option>
                    {PRIORITIES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <div className="field-hint" id="defect-priority-hint">
                    Usually set during triage. Leave it if you are unsure.
                  </div>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Creating defect…' : 'Create defect'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
