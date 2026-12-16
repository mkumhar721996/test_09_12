import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { FieldErrors, WriteResult } from './catalogApi'
import { Modal } from './Modal'

interface NameDialogProps {
  mode: 'add' | 'edit'
  initialName: string
  onSubmit: (name: string) => Promise<WriteResult>
  onClose: () => void
}

/** Add project / Rename project. */
export function NameDialog({ mode, initialName, onSubmit, onClose }: NameDialogProps) {
  const [name, setName] = useState(initialName)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (errors.name) input.current?.focus()
  }, [errors])

  const adding = mode === 'add'

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setErrors({ name: 'Project name is required. Enter a name.' })
      return
    }
    setErrors({})
    setFailed(false)
    setPending(true)
    const result = await onSubmit(name.trim())
    setPending(false)
    if (!result.ok && result.kind === 'invalid') setErrors(result.errors)
    else if (!result.ok && result.kind === 'failed') setFailed(true)
  }

  return (
    <Modal titleId="name-dlg-title" onClose={onClose}>
      <form className="stack" noValidate onSubmit={submit}>
        <h2 className="text-xl" id="name-dlg-title">
          {adding ? 'Add project' : 'Rename project'}
        </h2>
        <div className="field">
          <label htmlFor="f-name">
            Project name <span className="req-mark">(required)</span>
          </label>
          <input
            ref={input}
            className={`input${errors.name ? ' is-invalid' : ''}`}
            id="f-name"
            name="name"
            maxLength={80}
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={`f-name-err${adding ? ' f-name-hint' : ''}`}
          />
          {adding && (
            <div className="field-hint" id="f-name-hint">
              Reporters choose this when logging a defect.
            </div>
          )}
          <div className="field-error" id="f-name-err" hidden={!errors.name}>
            {errors.name}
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
            {pending ? (adding ? 'Adding project…' : 'Saving changes…') : adding ? 'Add project' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
