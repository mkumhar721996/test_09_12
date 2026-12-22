import { useEffect, useState } from 'react'
import iconsUrl from '../../design/icons.svg'
import { navigate } from '../navigate'
import type { TripDetail } from './trip.types'
import { formatDayDate, formatTripDates } from './trip-format'
import { fetchTrip, TripNotFoundError } from './trips-api'

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; trip: TripDetail }
  | { status: 'not-found' }
  | { status: 'error' }

const backToList = () => navigate('/trips')

function AllTripsButton() {
  return (
    <button type="button" className="btn btn-ghost" onClick={backToList}>
      <svg className="icon" aria-hidden="true">
        <use href={`${iconsUrl}#i-home`} />
      </svg>{' '}
      All trips
    </button>
  )
}

export default function TripItineraryPage({ id }: { id: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    fetchTrip(id).then(
      (trip) => !cancelled && setState({ status: 'loaded', trip }),
      (err) => !cancelled && setState({ status: err instanceof TripNotFoundError ? 'not-found' : 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  if (state.status === 'loading') {
    return (
      <div className="page" aria-busy="true">
        <div className="page-header">
          <div className="skeleton" style={{ height: 'var(--font-size-3xl)', width: '40%' }} />
        </div>
        <div className="page-body">
          <div className="card skeleton" style={{ height: 'var(--section-gap)' }} />
          <div className="card skeleton" style={{ height: 'var(--section-gap)' }} />
        </div>
      </div>
    )
  }

  if (state.status === 'not-found') {
    return (
      <div className="page">
        <div className="page-body">
          <div className="empty-state">
            <h2 style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-fg)' }}>Trip not found</h2>
            <p>This trip does not exist or is not yours. Go back to your trips and pick another.</p>
            <AllTripsButton />
          </div>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="page">
        <div className="page-header">
          <AllTripsButton />
        </div>
        <div className="page-body">
          <div className="alert alert-danger" role="alert">
            <p>This trip could not be loaded. Check your connection and try again.</p>
            <button type="button" className="btn btn-secondary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const { trip } = state
  return (
    <div className="page">
      <div className="page-header">
        <AllTripsButton />
        <h1 className="page-title">{trip.destination}</h1>
        <p className="muted">{formatTripDates(trip.startDate, trip.endDate, trip.dayCount)}</p>
      </div>
      <div className="page-body">
        <ol className="day-list" aria-label="Itinerary by day">
          {trip.days.map((day) => (
            <li key={day.date} className="card">
              <h3 className="day-head">
                Day {day.dayNumber}
                <span className="muted">{formatDayDate(day.date)}</span>
              </h3>
              {day.activities.length === 0 ? (
                <p className="free-day">No activities planned yet.</p>
              ) : (
                <ul className="act-list">
                  {day.activities.map((a) => (
                    <li key={a.id} className="act">
                      <time>{a.time}</time>
                      <span>{a.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
