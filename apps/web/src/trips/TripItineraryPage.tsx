import { useEffect, useState } from 'react'
import Icon from '../defects/Icon'
import AddActivityPanel from './AddActivityPanel'
import { fetchTrip } from './trips-api'
import type { Activity, Trip } from './trip.types'

type LoadState = { status: 'loading' } | { status: 'loaded'; trip: Trip } | { status: 'error' }

export default function TripItineraryPage({ tripId }: { tripId: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    fetchTrip(tripId).then(
      (trip) => !cancelled && setState({ status: 'loaded', trip }),
      () => !cancelled && setState({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [tripId])

  function onSaved(activity: Activity) {
    setState((s) =>
      s.status === 'loaded'
        ? {
            status: 'loaded',
            trip: {
              ...s.trip,
              days: s.trip.days.map((d) =>
                d.id === activity.day
                  ? { ...d, activities: [...d.activities, activity].sort((a, b) => a.time.localeCompare(b.time)) }
                  : d,
              ),
            },
          }
        : s,
    )
    setAddOpen(false)
  }

  if (state.status === 'loading') return <div className="skeleton" aria-busy="true" />
  if (state.status === 'error') {
    return (
      <div className="alert alert-danger" role="alert">
        The itinerary could not be loaded.
      </div>
    )
  }

  const { trip } = state
  return (
    <div className="page">
      <header className="page-header">
        <h1>{trip.name} itinerary</h1>
        <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
          <Icon name="plus" />
          Add activity
        </button>
      </header>
      <div className="page-body stack">
        {trip.days.map((day) => (
          <section key={day.id} aria-labelledby={`day-${day.id}`} className="card stack">
            <h2 id={`day-${day.id}`}>{day.label}</h2>
            {day.activities.length === 0 ? (
              <div className="empty-state">
                <p>No activities planned.</p>
                <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(true)}>
                  Add an activity
                </button>
              </div>
            ) : (
              <ul>
                {day.activities.map((a) => (
                  <li key={a.id}>
                    <time>{a.time}</time> <span>{a.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {addOpen && (
        <AddActivityPanel
          tripId={trip.id}
          days={trip.days}
          onSaved={onSaved}
          onCancel={() => setAddOpen(false)}
        />
      )}
    </div>
  )
}
