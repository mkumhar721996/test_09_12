import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { ActivityKind, AddActivityInput, TripDay } from './types'

const KINDS: ActivityKind[] = ['Sight', 'Food', 'Transport', 'Stay', 'Flight']

interface Props {
  days: TripDay[]
  onSubmit: (input: AddActivityInput) => Promise<void>
  onClose: () => void
}

export function AddActivityDialog({ days, onSubmit, onClose }: Props) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [dayIndex, setDayIndex] = useState(0)
  const [time, setTime] = useState('10:00')
  const [kind, setKind] = useState<ActivityKind>('Sight')
  const [nameError, setNameError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null
    nameRef.current?.focus()
    return () => trigger?.focus()
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setNameError(true)
      nameRef.current?.focus()
      return
    }
    setNameError(false)
    setFailed(false)
    setSubmitting(true)
    try {
      await onSubmit({ name: name.trim(), dayIndex, time, kind })
    } catch {
      setFailed(true)
      setSubmitting(false)
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose()
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-activity-title"
        onKeyDown={handleKeyDown}
      >
        <form className="stack" onSubmit={handleSubmit} noValidate>
          <h2 id="add-activity-title" className="text-2xl font-semibold">
            Add activity
          </h2>
          <div className="field">
            <label htmlFor="activity-name">Activity name</label>
            <input
              ref={nameRef}
              className={`input${nameError ? ' is-invalid' : ''}`}
              id="activity-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tram 28 to Graça"
              aria-invalid={nameError || undefined}
              aria-describedby={nameError ? 'activity-name-error' : undefined}
            />
            {nameError && (
              <p className="field-error" id="activity-name-error" role="alert">
                Enter a name for this activity.
              </p>
            )}
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="activity-day">Day</label>
              <select
                className="input"
                id="activity-day"
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
              >
                {days.map((day, i) => (
                  <option key={day.label} value={i}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="activity-time">Time</label>
              <input
                className="input"
                id="activity-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="activity-kind">Type</label>
            <select
              className="input"
              id="activity-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as ActivityKind)}
            >
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          {failed && (
            <p className="field-error" role="alert">
              We could not add this activity. Try again.
            </p>
          )}
          <div className="form-actions">
            <button className="btn btn-secondary" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              Add activity
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
