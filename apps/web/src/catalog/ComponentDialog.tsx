import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { CatalogProject, FieldErrors, WriteResult } from './catalogApi'
import { Modal } from './Modal'

interface ComponentDialogProps {
  mode: 'add' | 'edit'
  projects: CatalogProject[]
  initialName: string
  initialProjectId: string
  onSubmit: (name: string, projectId: string) => Promise<WriteResult>
  onClose: () => void
}

/** Add component / Edit component (rename and move). */
export function ComponentDialog({
  mode,
  projects,
  initialName,
  initialProjectId,
  onSubmit,
  onClose,
}: ComponentDialogProps) {
  const [name, setName] = useState(initialName)
  const [projectId, setProjectId] = useState(initialProjectId)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const projectSelect = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    if (errors.name) nameInput.current?.focus()
    else if (errors.projectId) projectSelect.current?.focus()
  }, [errors])

  const adding = mode === 'add'
  const choices = projects.filter((p) => !p.archived || p.id === initialProjectId)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: FieldErrors = {}
    if (!name.trim()) found.name = 'Component name is required. Enter a name.'
    if (!projectId) found.projectId = 'Choose a project. A component belongs to exactly one project.'
    setErrors(found)
    if (found.name || found.projectId) return
    setFailed(false)
    setPending(true)
    const result = await onSubmit(name.trim(), projectId)
    setPending(false)
    if (!result.ok && result.kind === 'invalid') setErrors(result.errors)
    else if (!result.ok && result.kind === 'failed') setFailed(true)
  }

  return (
    <Modal titleId="comp-dlg-title" onClose={onClose}>
      <form className="stack" noValidate onSubmit={submit}>
        <h2 className="text-xl" id="comp-dlg-title">
          {adding ? 'Add component' : 'Edit component'}
        </h2>
        <div className="field">
          <label htmlFor="f-name">
            Component name <span className="req-mark">(required)</span>
          </label>
          <input
            ref={nameInput}
            className={`input${errors.name ? ' is-invalid' : ''}`}
            id="f-name"
            name="name"
            maxLength={80}
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby="f-name-err"
          />
          <div className="field-error" id="f-name-err" hidden={!errors.name}>
            {errors.name}
          </div>
        </div>
        <div className="field">
          <label htmlFor="f-proj">
            Project <span className="req-mark">(required)</span>
          </label>
          <select
            ref={projectSelect}
            className={`select${errors.projectId ? ' is-invalid' : ''}`}
            id="f-proj"
            name="project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            aria-invalid={errors.projectId ? true : undefined}
            aria-describedby="f-proj-err f-proj-hint"
          >
            <option value="">Choose a project</option>
            {choices.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="field-hint" id="f-proj-hint">
            {adding
              ? 'A component belongs to exactly one project.'
              : 'Choose another project to move this component. Defects already tagged to it keep the tag.'}
          </div>
          <div className="field-error" id="f-proj-err" hidden={!errors.projectId}>
            {errors.projectId}
          </div>
        </div>
        {failed && (
          <div className="alert alert-danger" role="alert">
            <div>
              <strong>Your change was not saved</strong>
              <p>Something went wrong on our side. Try again in a moment.</p>
            </div>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? (adding ? 'Adding component…' : 'Saving changes…') : adding ? 'Add component' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
