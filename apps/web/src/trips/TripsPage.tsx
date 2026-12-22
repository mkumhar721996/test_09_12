import { useEffect, useState } from 'react'
import { navigate } from '../navigate'
import type { TripSummary } from './trip.types'
import { formatTripDates } from './trip-format'
import { fetchTrips } from './trips-api'

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; trips: TripSummary[] }
  | { status: 'error'; retried: boolean }

export default function TripsPage({ onNewTrip }: { onNewTrip?: () => void }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState((prev) => (prev.status === 'error' ? prev : { status: 'loading' }))
    fetchTrips().then(
      (trips) => !cancelled && setState({ status: 'loaded', trips }),
      () => !cancelled && setState({ status: 'error', retried: attempt > 0 }),
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  return (
    <div className="page" aria-busy={state.status === 'loading'}>
      <div className="page-header">
        <h1 className="page-title">Trips</h1>
      </div>
      <div className="page-body">
        {state.status === 'loading' && (
          <div className="card stack">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 'var(--control-height-lg)' }} />
            ))}
          </div>
        )}
        {state.status === 'error' && (
          <div className="alert alert-danger" role="alert">
            <p>
              {state.retried
                ? 'Your trips still could not be loaded. Wait a moment, then try again.'
                : 'Your trips could not be loaded. Check your connection and try again.'}
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        )}
        {state.status === 'loaded' && state.trips.length === 0 && (
          <div className="empty-state">
            <h3>No trips yet</h3>
            <p>Create a trip to start planning flights, stays and activities.</p>
            <button type="button" className="btn btn-primary" onClick={onNewTrip}>
              New trip
            </button>
          </div>
        )}
        {state.status === 'loaded' && state.trips.length > 0 && (
          <section className="card" aria-label="Your trips">
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {state.trips.map((trip) => (
                <li key={trip.id}>
                  <button
                    type="button"
                    className="list-row trip-row"
                    onClick={() => navigate(`/trips/${encodeURIComponent(trip.id)}`)}
                  >
                    <span className="trip-main">
                      <span className="trip-name">{trip.destination}</span>
                      <span className="muted">{formatTripDates(trip.startDate, trip.endDate, trip.dayCount)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
