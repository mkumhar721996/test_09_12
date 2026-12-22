import { useEffect, useRef, useState, type FormEvent } from 'react'
import { canCreate, endBeforeStart, type NewTripValues } from './new-trip'

export default function NewTripPanel({
  onCreate,
  onCancel,
}: {
  onCreate: (trip: NewTripValues) => void
  onCancel: () => void
}) {
  const [values, setValues] = useState<NewTripValues>({ destination: '', startDate: '', endDate: '' })
  const destinationRef = useRef<HTMLInputElement>(null)
  const invalidEnd = endBeforeStart(values)

  useEffect(() => {
    destinationRef.current?.focus()
  }, [])

  // Keep the latest onCancel in a ref so the listener is bound once, not on every parent render.
  const onCancelRef = useRef(onCancel)
  onCancelRef.current = onCancel

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancelRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const set = (key: keyof NewTripValues) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (canCreate(values)) onCreate(values)
  }

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="nt-h" data-layout="form">
        <h3 id="nt-h">New trip</h3>
        <form onSubmit={submit} noValidate>
          <div className="stack">
            <div className="field">
              <label htmlFor="destination">Destination</label>
              <input
                className="input"
                id="destination"
                ref={destinationRef}
                placeholder="City or country"
                autoComplete="off"
                value={values.destination}
                onChange={set('destination')}
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="start-date">Start date</label>
                <input
                  className="input"
                  id="start-date"
                  type="date"
                  value={values.startDate}
                  onChange={set('startDate')}
                />
              </div>
              <div className="field">
                <label htmlFor="end-date">End date</label>
                <input
                  className="input"
                  id="end-date"
                  type="date"
                  value={values.endDate}
                  onChange={set('endDate')}
                  aria-describedby="end-error"
                  aria-invalid={invalidEnd}
                />
                {invalidEnd && (
                  <p className="field-error" id="end-error" role="alert">
                    End date must be on or after the start date.
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={!canCreate(values)}>
              Create trip
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
