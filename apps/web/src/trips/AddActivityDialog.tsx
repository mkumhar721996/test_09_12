import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import type { ActivityKind, NewActivityInput, TripDay } from './trip.types'

const KINDS: ActivityKind[] = ['Sight', 'Food', 'Transport', 'Stay', 'Flight']
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'

interface Props {
  days: TripDay[]
  onClose: () => void
  onAdd: (input: NewActivityInput) => Promise<void>
}

export default function AddActivityDialog({ days, onClose, onAdd }: Props) {
  const titleId = useId()
  const errorId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [dayIndex, setDayIndex] = useState(0)
  const [time, setTime] = useState('10:00')
  const [kind, setKind] = useState<ActivityKind>('Sight')
  const [nameError, setNameError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [saving, setSaving] = useState(false)

  // Focus moves in on open; the page returns it to the opener on close.
  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key !== 'Tab') return
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setNameError(true)
      nameRef.current?.focus()
      return
    }
    setNameError(false)
    setSaveError(false)
    setSaving(true)
    try {
      await onAdd({ title: name.trim(), dayIndex, time, kind })
    } catch {
      setSaveError(true)
      setSaving(false)
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
      >
        <form className="stack" noValidate onSubmit={onSubmit}>
          <h2 id={titleId} className="text-2xl font-semibold">
            Add activity
          </h2>
          {saveError && (
            <div className="alert alert-danger" role="alert">
              We could not add this activity. Try again.
            </div>
          )}
          <div className="field">
            <label htmlFor="a-title">Activity name</label>
            <input
              ref={nameRef}
              className="input"
              id="a-title"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={nameError || undefined}
              aria-describedby={nameError ? errorId : undefined}
              placeholder="Tram 28 to Graça"
            />
            {nameError && (
              <p className="field-error" id={errorId} role="alert">
                Enter a name for this activity.
              </p>
            )}
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="a-day">Day</label>
              <select className="input" id="a-day" value={dayIndex} onChange={(e) => setDayIndex(Number(e.target.value))}>
                {days.map((day, i) => (
                  <option key={day.label} value={i}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="a-time">Time</label>
              <input className="input" id="a-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="a-kind">Type</label>
            <select className="input" id="a-kind" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind)}>
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button className="btn btn-secondary" type="button" onClick={onClose}>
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
