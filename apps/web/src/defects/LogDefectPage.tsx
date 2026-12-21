import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ACCEPT, MAX_FILES, checkFile, formatSize } from '../attachments/attachment-rules'
import { navigate } from '../navigate'
import { ApiError, type Defect } from './defects-api'
import Icon from './Icon'
import {
  AttachmentFailedError,
  getLogOptions,
  logDefect,
  type LogOptions,
  type LogProject,
} from './log-defect-api'
import './log-defect.css'

type FieldName = 'title' | 'description' | 'project' | 'component'
type Errors = Partial<Record<FieldName, string>>
interface PickedFile {
  file: File
  failed: boolean
}

const FIELD_ORDER: FieldName[] = ['title', 'description', 'project', 'component']
const FIELD_IDS: Record<FieldName, string> = {
  title: 'log-title',
  description: 'log-description',
  project: 'log-project',
  component: 'log-component',
}

const notMemberMessage = (p: LogProject) =>
  `You are not a member of ${p.name}. Choose a project you belong to, or ask its admin to add you.`

export default function LogDefectPage({ onLogged }: { onLogged: (defect: Defect) => void }) {
  const [options, setOptions] = useState<LogOptions>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [projectId, setProjectId] = useState('')
  const [component, setComponent] = useState('')
  const [files, setFiles] = useState<PickedFile[]>([])
  const [fileError, setFileError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState('')
  // One id per mounted form: a retry or a double submit logs the same defect once.
  const [clientRequestId] = useState(() => crypto.randomUUID())
  const sendingRef = useRef(false)
  const pickerRef = useRef<HTMLInputElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let cancelled = false
    getLogOptions().then(
      (o) => !cancelled && setOptions(o),
      () => !cancelled && setLoadFailed(true),
    )
    return () => {
      cancelled = true
    }
  }, [])

  const project = options?.projects.find((p) => p.id === projectId)

  function validate(): Errors {
    const e: Errors = {}
    if (!title.trim()) e.title = 'Enter a title.'
    if (!description.trim()) e.description = 'Enter a description.'
    if (!project) e.project = 'Select a project.'
    else if (!project.member) e.project = notMemberMessage(project)
    else if (project.components.length === 0) {
      e.component = `No components defined for ${project.name}. A defect needs a component, so it can’t be logged yet.`
    } else if (!component) e.component = 'Select a component.'
    return e
  }

  // A non-member project is flagged as soon as it is chosen; the rest waits for a submit.
  const errors: Errors = submitted ? validate() : project && !project.member ? { project: notMemberMessage(project) } : {}
  const errorCount = Object.keys(errors).length

  function addPicked(list: FileList | null) {
    if (!list) return
    const next = [...files]
    let refused = ''
    for (const file of Array.from(list)) {
      const reason = checkFile(file, next.length)
      if (reason) refused = `“${file.name}” was not added. ${reason}`
      else next.push({ file, failed: false })
    }
    setFiles(next)
    setFileError(refused)
    if (pickerRef.current) pickerRef.current.value = ''
  }

  function removeFile(index: number) {
    const next = files.filter((_, i) => i !== index)
    setFiles(next)
    setFileError('')
    if (!next.some((f) => f.failed)) setFailure('')
    addButtonRef.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sendingRef.current) return
    setSubmitted(true)
    setFailure('')
    const found = validate()
    const first = FIELD_ORDER.find((f) => found[f])
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }
    sendingRef.current = true
    setSending(true)
    setFiles((current) => current.map((f) => ({ ...f, failed: false })))
    try {
      const defect = await logDefect(
        { title: title.trim(), description: description.trim(), projectId, component },
        files.map((f) => f.file),
        clientRequestId,
      )
      onLogged(defect)
    } catch (err) {
      if (err instanceof AttachmentFailedError) {
        const names = new Set(err.files.map((f) => f.fileName))
        setFiles((current) => current.map((f) => ({ ...f, failed: names.has(f.file.name) })))
        const name = err.files[0]?.fileName ?? 'A file'
        setFailure(
          `No defect logged. “${name}” failed to upload. Your title, description, project and component are kept. Log the defect again to retry the upload, or remove the file.`,
        )
      } else if (err instanceof ApiError) {
        setFailure(
          err.status === 403
            ? `No defect logged. ${project ? notMemberMessage(project) : 'You are not a member of this project.'}`
            : 'No defect logged. The server did not accept the form. Check the fields and try again.',
        )
      } else {
        setFiles((current) => current.map((f) => ({ ...f, failed: true })))
        setFailure(
          'We could not reach the server, so the defect may not have been logged. Your entries are kept. Log the defect again; it will not be logged twice.',
        )
      }
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  const componentHint = !project
    ? 'Components depend on the project you pick.'
    : project.member && project.components.length === 0
      ? null
      : project.member
        ? `Only components of ${project.name} are listed.`
        : null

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
          <h1>Log a defect</h1>
        </div>
      </div>

      <div className="page-body form-page">
        {loadFailed ? (
          <div className="alert alert-danger" role="alert">
            <div>
              <strong>We couldn’t load the form.</strong> Check your connection and reload the page.
            </div>
          </div>
        ) : !options ? (
          <div aria-busy="true">
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <p className="muted" role="status">
              Loading the form…
            </p>
          </div>
        ) : (
          <form className="stack form-card" noValidate aria-label="Log a defect" onSubmit={submit}>
            {(errorCount > 0 || failure) && (
              <div className="alert alert-danger" role="alert">
                <div>
                  {errorCount > 0 ? (
                    <>
                      <strong>No defect logged.</strong> Fix {errorCount} {errorCount > 1 ? 'fields' : 'field'} below.
                      What you entered is kept.
                    </>
                  ) : (
                    failure
                  )}
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor={FIELD_IDS.title}>Title</label>
              <input
                className={`input${errors.title ? ' is-invalid' : ''}`}
                id={FIELD_IDS.title}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What goes wrong, in one line"
                autoComplete="off"
                aria-describedby="log-title-error"
              />
              {errors.title && (
                <div className="field-error" id="log-title-error" role="alert">
                  {errors.title}
                </div>
              )}
            </div>

            <div className="field">
              <label htmlFor={FIELD_IDS.description}>Description</label>
              <textarea
                className={`textarea${errors.description ? ' is-invalid' : ''}`}
                id={FIELD_IDS.description}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Steps to reproduce, what you expected and what happened"
                aria-describedby="log-description-error"
              />
              {errors.description && (
                <div className="field-error" id="log-description-error" role="alert">
                  {errors.description}
                </div>
              )}
            </div>

            <div className="two-col">
              <div className="field">
                <label htmlFor={FIELD_IDS.project}>Project</label>
                <select
                  className={`select${errors.project ? ' is-invalid' : ''}`}
                  id={FIELD_IDS.project}
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value)
                    setComponent('')
                  }}
                  aria-describedby="log-project-error"
                >
                  <option value="">Select a project</option>
                  {options.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {errors.project && (
                  <div className="field-error" id="log-project-error" role="alert">
                    {errors.project}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor={FIELD_IDS.component}>Component</label>
                <select
                  className={`select${errors.component ? ' is-invalid' : ''}`}
                  id={FIELD_IDS.component}
                  value={component}
                  onChange={(e) => setComponent(e.target.value)}
                  disabled={!project || !project.member || project.components.length === 0}
                  aria-describedby="log-component-hint log-component-error"
                >
                  {!project ? (
                    <option value="">Select a project first</option>
                  ) : project.member && project.components.length === 0 ? (
                    <option value="">No components defined</option>
                  ) : (
                    <>
                      <option value="">Select a component</option>
                      {project.components.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                <div className="field-hint" id="log-component-hint">
                  {project && project.member && project.components.length === 0 ? (
                    <>
                      <strong>No components defined</strong> for {project.name}. Ask a project admin to add one in
                      Access, Roles &amp; Projects, then log the defect.
                    </>
                  ) : (
                    componentHint
                  )}
                </div>
                {errors.component && (
                  <div className="field-error" id="log-component-error" role="alert">
                    {errors.component}
                  </div>
                )}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Reporter</span>
              <div className="reporter">
                <Icon name="user" />
                <span>{options.reporter} (you)</span>
              </div>
              <div className="field-hint">
                Added automatically. Severity and priority are set later by testers and managers.
              </div>
            </div>

            <div className="field">
              <span className="field-label" id="log-attachments-label">
                Attachments <span className="muted">(optional)</span>
              </span>
              <ul className="files" aria-labelledby="log-attachments-label">
                {files.map(({ file, failed }, index) => (
                  <li key={`${file.name}-${index}`} className={`file${failed ? ' is-failed' : ''}`}>
                    <Icon name="tag" />
                    <span className="file-name">{file.name}</span>
                    <span className="file-meta">
                      {failed ? 'Upload failed. This file did not upload.' : formatSize(file.size)}
                    </span>
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => removeFile(index)}
                    >
                      <Icon name="trash" />
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className="cluster">
                <input
                  ref={pickerRef}
                  type="file"
                  multiple
                  hidden
                  accept={ACCEPT}
                  aria-label="Add files"
                  onChange={(e) => addPicked(e.target.files)}
                />
                <button
                  ref={addButtonRef}
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => pickerRef.current?.click()}
                >
                  <Icon name="plus" />
                  Add a file
                </button>
                <span className="field-hint">
                  {files.length} of {MAX_FILES} files
                </span>
              </div>
              <div className="field-hint">Up to 5 files, 10 MB each. Images, PDF, Word, Excel and plain text.</div>
              {fileError && (
                <div className="field-error" role="alert">
                  {fileError}
                </div>
              )}
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={sending}>
                {sending ? 'Logging defect…' : 'Log defect'}
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => navigate('/defects')}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
