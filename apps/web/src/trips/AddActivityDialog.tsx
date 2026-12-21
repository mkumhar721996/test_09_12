import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react'
import { ACTIVITY_KINDS, ActivityKind, TripDay } from './trip-model'
import { NewActivityInput } from './trips-api'

interface Props {
  days: Pick<TripDay, 'index' | 'label'>[]
  onCancel: () => void
  /** Resolves when the activity is saved; the parent then closes the dialog. */
  onSubmit: (input: NewActivityInput) => Promise<void>
}

const FOCUSABLE = 'input:not([disabled]),select:not([disabled]),button:not([disabled])'

export default function AddActivityDialog({ days, onCancel, onSubmit }: Props) {
  // The element that opened the dialog, read once on the first render, gets focus back on close.
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [dayIndex, setDayIndex] = useState(String(days[0]?.index ?? 0))
  const [time, setTime] = useState('10:00')
  const [kind, setKind] = useState<ActivityKind>('Sight')
  const [nameError, setNameError] = useState(false)
  const [timeError, setTimeError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    nameRef.current?.focus()
    return () => opener?.focus()
  }, [opener])

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const name = title.trim()
    setSaveError(false)
    setNameError(!name)
    setTimeError(!time)
    if (!name) {
      nameRef.current?.focus()
      return
    }
    if (!time) return
    setSaving(true)
    try {
      await onSubmit({ dayIndex: Number(dayIndex), title: name, time, kind })
    } catch {
      setSaveError(true)
      setSaving(false)
    }
  }

  return (
    <>
      <div className="backdrop" />
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-activity-title"
        onKeyDown={onKeyDown}
      >
        <form className="stack" noValidate onSubmit={submit}>
          <h2 id="add-activity-title" className="text-2xl font-semibold">
            Add activity
          </h2>
          <div className="field">
            <label htmlFor="activity-name">Activity name</label>
            <input
              ref={nameRef}
              className="input"
              id="activity-name"
              required
              placeholder="Tram 28 to Graça"
              value={title}
              aria-invalid={nameError || undefined}
              aria-describedby={nameError ? 'activity-name-error' : undefined}
              onChange={(e) => setTitle(e.target.value)}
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
              <select className="input" id="activity-day" value={dayIndex} onChange={(e) => setDayIndex(e.target.value)}>
                {days.map((day) => (
                  <option key={day.index} value={day.index}>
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
                required
                value={time}
                aria-invalid={timeError || undefined}
                aria-describedby={timeError ? 'activity-time-error' : undefined}
                onChange={(e) => setTime(e.target.value)}
              />
              {timeError && (
                <p className="field-error" id="activity-time-error" role="alert">
                  Enter a time for this activity.
                </p>
              )}
            </div>
          </div>
          <div className="field">
            <label htmlFor="activity-kind">Type</label>
            <select className="input" id="activity-kind" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind)}>
              {ACTIVITY_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          {saveError && (
            <p className="field-error" role="alert">
              We could not add this activity. Try again.
            </p>
          )}
          <div className="form-actions">
            <button className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add activity'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
