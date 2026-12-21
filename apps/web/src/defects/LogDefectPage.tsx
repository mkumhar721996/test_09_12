import { useEffect, useRef, useState, type FormEvent } from 'react'
import { checkFile, ACCEPT, formatSize, MAX_FILES } from '../attachments/attachment-rules'
import { navigate } from '../navigate'
import type { Defect } from './defects-api'
import Icon from './Icon'
import { AttachmentFailedError, getLogOptions, logDefect, type LogOptions } from './log-defect-api'
import './log-defect.css'

interface FormFile {
  key: number
  file: File
  failed: boolean
}

type FieldName = 'title' | 'description' | 'project' | 'component'
type Errors = Partial<Record<FieldName, string>>

let fileKey = 0

export default function LogDefectPage({ onLogged }: { onLogged: (defect: Defect) => void }) {
  const [options, setOptions] = useState<LogOptions | null>(null)
  const [optionsFailed, setOptionsFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [projectId, setProjectId] = useState('')
  const [component, setComponent] = useState('')
  const [files, setFiles] = useState<FormFile[]>([])
  const [fileError, setFileError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  // One id per mounted form, so a retry or double submit is the same request on the server.
  const [clientRequestId] = useState(() => crypto.randomUUID())
  const refs = {
    title: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null),
    project: useRef<HTMLSelectElement>(null),
    component: useRef<HTMLSelectElement>(null),
  }
  const picker = useRef<HTMLInputElement>(null)

  const load = () => {
    setOptionsFailed(false)
    getLogOptions().then(setOptions, () => setOptionsFailed(true))
  }
  useEffect(load, [])

  const project = options?.projects.find((p) => p.id === projectId)

  const errors: Errors = {}
  if (!title.trim()) errors.title = 'Enter a title.'
  if (!description.trim()) errors.description = 'Enter a description.'
  if (!project) errors.project = 'Select a project.'
  else if (!project.member) {
    errors.project = `You are not a member of ${project.name}. Choose a project you belong to, or ask its admin to add you.`
  } else if (project.components.length === 0) {
    errors.component = `No components defined for ${project.name}. A defect needs a component, so it can’t be logged yet.`
  } else if (!component) errors.component = 'Select a component.'

  // A project the user cannot log against is explained as soon as it is chosen.
  const shown: Errors = submitted ? errors : project && !project.member ? { project: errors.project } : {}
  const shownKeys = Object.keys(shown) as FieldName[]
  const failedFile = files.find((f) => f.failed)

  const onProject = (id: string) => {
    setProjectId(id)
    setComponent('')
  }

  const addFiles = (picked: File[]) => {
    let next = files
    let error = ''
    for (const file of picked) {
      const reason = checkFile(file, next.length)
      if (reason) error = `“${file.name}” was not added. ${reason}`
      else next = [...next, { key: ++fileKey, file, failed: false }]
    }
    setFiles(next)
    setFileError(error)
  }

  const removeFile = (key: number) => {
    setFiles(files.filter((f) => f.key !== key))
    setFileError('')
    picker.current?.focus()
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    setSubmitted(true)
    setSendError('')
    const first = (['title', 'description', 'project', 'component'] as const).find((k) => errors[k])
    if (first) {
      refs[first].current?.focus()
      return
    }
    setSending(true)
    try {
      const defect = await logDefect(
        { title, description, projectId, component },
        files.map((f) => f.file),
        clientRequestId,
      )
      onLogged(defect)
    } catch (error) {
      if (error instanceof AttachmentFailedError) {
        const names = new Set(error.files.map((f) => f.fileName))
        setFiles(files.map((f) => ({ ...f, failed: names.has(f.file.name) })))
      } else if (files.length > 0 && error instanceof TypeError) {
        // The request may or may not have reached the server; resubmitting is safe.
        setFiles(files.map((f) => ({ ...f, failed: true })))
        setSendError('No defect may have been logged because the connection dropped. Log the defect again to retry; it is only logged once.')
      } else {
        setSendError('We could not log the defect. Try again in a moment.')
      }
    } finally {
      setSending(false)
    }
  }

  const invalid = (name: FieldName) => (shown[name] ? true : undefined)

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Boards</li>
              <li>
                <a
                  href="/defects"
                  onClick={(e) => {
                    e.preventDefault()
                    navigate('/defects')
                  }}
                >
                  Defects
                </a>
              </li>
              <li aria-current="page">Log a defect</li>
            </ol>
          </nav>
          <h1 className="page-title" style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-heading)', margin: 0 }}>
            Log a defect
          </h1>
        </div>
      </div>
      <div className="page-body form-page">
        {optionsFailed && (
          <div>
            <div className="alert alert-danger" role="alert">
              <div>
                <strong>We couldn’t load the form.</strong> Check your connection and try again.
              </div>
            </div>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Retry
            </button>
          </div>
        )}
        {!options && !optionsFailed && (
          <p style={{ color: 'var(--color-fg-muted)' }} role="status">
            Loading the form…
          </p>
        )}
        {options && (
          <form className="stack form-card" noValidate onSubmit={submit}>
            {shownKeys.length > 0 && (
              <div className="alert alert-danger" role="alert">
                <div>
                  <strong>No defect logged.</strong> Fix {shownKeys.length} {shownKeys.length > 1 ? 'fields' : 'field'} below. What you
                  entered is kept.
                </div>
              </div>
            )}
            {shownKeys.length === 0 && failedFile && (
              <div className="alert alert-danger" role="alert">
                <div>
                  <strong>No defect logged.</strong>{' '}
                  {sendError ||
                    `“${failedFile.file.name}” failed to upload. Your title, description, project and component are kept. Log the defect again to retry the upload, or remove the file.`}
                </div>
              </div>
            )}
            {shownKeys.length === 0 && !failedFile && sendError && (
              <div className="alert alert-danger" role="alert">
                <div>{sendError}</div>
              </div>
            )}

            <div className="field">
              <label htmlFor="log-title">Title</label>
              <input
                ref={refs.title}
                id="log-title"
                className={`input${shown.title ? ' is-invalid' : ''}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What goes wrong, in one line"
                autoComplete="off"
                aria-invalid={invalid('title')}
                aria-describedby="log-title-error"
              />
              <div className="field-error" id="log-title-error" role="alert" hidden={!shown.title}>
                {shown.title}
              </div>
            </div>

            <div className="field">
              <label htmlFor="log-description">Description</label>
              <textarea
                ref={refs.description}
                id="log-description"
                className={`textarea${shown.description ? ' is-invalid' : ''}`}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Steps to reproduce, what you expected and what happened"
                aria-invalid={invalid('description')}
                aria-describedby="log-description-error"
              />
              <div className="field-error" id="log-description-error" role="alert" hidden={!shown.description}>
                {shown.description}
              </div>
            </div>

            <div className="two-col">
              <div className="field">
                <label htmlFor="log-project">Project</label>
                <select
                  ref={refs.project}
                  id="log-project"
                  className={`select${shown.project ? ' is-invalid' : ''}`}
                  value={projectId}
                  onChange={(e) => onProject(e.target.value)}
                  aria-invalid={invalid('project')}
                  aria-describedby="log-project-error"
                >
                  <option value="">Select a project</option>
                  {options.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <div className="field-error" id="log-project-error" role="alert" hidden={!shown.project}>
                  {shown.project}
                </div>
              </div>
              <div className="field">
                <label htmlFor="log-component">Component</label>
                <select
                  ref={refs.component}
                  id="log-component"
                  className={`select${shown.component ? ' is-invalid' : ''}`}
                  value={component}
                  onChange={(e) => setComponent(e.target.value)}
                  disabled={!project || !project.member || project.components.length === 0}
                  aria-invalid={invalid('component')}
                  aria-describedby="log-component-error log-component-hint"
                >
                  {!project && <option value="">Select a project first</option>}
                  {project && project.components.length === 0 && <option value="">No components defined</option>}
                  {project && project.components.length > 0 && <option value="">Select a component</option>}
                  {project?.components.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <div className="field-hint" id="log-component-hint">
                  {!project && 'Components depend on the project you pick.'}
                  {project && project.components.length === 0 && (
                    <>
                      <strong>No components defined</strong> for {project.name}. Ask a project admin to add one in Access, Roles &amp;
                      Projects, then log the defect.
                    </>
                  )}
                  {project && project.components.length > 0 && `Only components of ${project.name} are listed.`}
                </div>
                <div className="field-error" id="log-component-error" role="alert" hidden={!shown.component}>
                  {shown.component}
                </div>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Reporter</span>
              <div className="reporter">
                <Icon name="user" />
                <span>{options.reporter} (you)</span>
              </div>
              <div className="field-hint">Added automatically. Severity and priority are set later by testers and managers.</div>
            </div>

            <div className="field">
              <span className="field-label" id="log-attachments-label">
                Attachments <span style={{ color: 'var(--color-fg-muted)' }}>(optional)</span>
              </span>
              <ul className="files" aria-labelledby="log-attachments-label">
                {files.map((f) => (
                  <li key={f.key} className={`file${f.failed ? ' is-failed' : ''}`}>
                    <Icon name="tag" />
                    <span className="file-name">{f.file.name}</span>
                    <span className="file-meta">{f.failed ? 'Upload failed. This file did not upload.' : formatSize(f.file.size)}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove ${f.file.name}`}
                      onClick={() => removeFile(f.key)}
                    >
                      <Icon name="trash" />
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className="cluster" style={{ gap: 'var(--space-2)' }}>
                <input
                  ref={picker}
                  data-testid="file-input"
                  type="file"
                  multiple
                  hidden
                  accept={ACCEPT}
                  onChange={(e) => {
                    addFiles(Array.from(e.target.files ?? []))
                    e.target.value = ''
                  }}
                />
                <button type="button" className="btn btn-secondary" onClick={() => picker.current?.click()}>
                  <Icon name="plus" />
                  Add a file
                </button>
                <span className="field-hint">
                  {files.length} of {MAX_FILES} files
                </span>
              </div>
              <div className="field-hint">Up to 5 files, 10 MB each. Images, PDF, Word, Excel and plain text.</div>
              <div className="field-error" role="alert" hidden={!fileError}>
                {fileError}
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={sending}>
                {sending ? 'Logging defect…' : 'Log defect'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/defects')}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
