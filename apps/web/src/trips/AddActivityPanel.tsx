import { useState } from 'react'
import { addActivity } from './trips-api'
import type { Activity, TripDay } from './trip.types'

interface Props {
  tripId: string
  days: TripDay[]
  onSaved: (activity: Activity) => void
  onCancel: () => void
}

export default function AddActivityPanel({ tripId, days, onSaved, onCancel }: Props) {
  const [name, setName] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  const canSave = name.trim() !== '' && day !== '' && time !== '' && !saving

  async function save() {
    setSaving(true)
    setError(false)
    try {
      onSaved(await addActivity(tripId, { name: name.trim(), day, time }))
    } catch {
      setError(true)
      setSaving(false)
    }
  }

  return (
    <>
      <div className="backdrop" />
      <div className="modal stack" role="dialog" aria-modal="true" aria-labelledby="add-activity-title">
        <h2 id="add-activity-title">Add activity</h2>
        {error && (
          <div className="alert alert-danger" role="alert">
            The activity could not be saved. Try again.
          </div>
        )}
        <div className="field">
          <label htmlFor="activity-name">Activity name</label>
          <input id="activity-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="activity-day">Day</label>
          <select id="activity-day" className="select" value={day} onChange={(e) => setDay(e.target.value)}>
            <option value="" />
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="activity-time">Time</label>
          <input
            id="activity-time"
            className="input"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <div className="cluster">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!canSave} onClick={save}>
            {saving ? 'Saving…' : 'Save activity'}
          </button>
        </div>
      </div>
    </>
  )
}
