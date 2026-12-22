import { useEffect, useState } from 'react'
import Icon from '../defects/Icon'
import NewTripPanel from './NewTripPanel'
import { formatTripDates, toTrip, type NewTripValues, type Trip } from './new-trip'

const TOAST_MS = 4000

// Trips are kept in this screen's state only: nothing is persisted.
export default function TripsPage({ initialTrips }: { initialTrips: Trip[] }) {
  const [trips, setTrips] = useState(initialTrips)
  const [panelOpen, setPanelOpen] = useState(false)
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const create = (values: NewTripValues) => {
    const trip = toTrip(values)
    setTrips((current) => [trip, ...current])
    setPanelOpen(false)
    setToast(`Trip to ${trip.destination} created`)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Trips</h2>
      </div>
      <div className="page-body">
        {trips.length === 0 ? (
          <div className="empty-state">
            <h3>No trips yet</h3>
            <p>Create a trip to start planning flights, stays and activities.</p>
            <button className="btn btn-primary" type="button" onClick={() => setPanelOpen(true)}>
              New trip
            </button>
          </div>
        ) : (
          <section className="card" aria-labelledby="up-h">
            <div className="card-header">
              <h3 id="up-h">
                Upcoming trips <span className="muted">({trips.length})</span>
              </h3>
              <button
                className="btn btn-primary btn-icon"
                type="button"
                aria-label="New trip"
                onClick={() => setPanelOpen(true)}
              >
                <Icon name="plus" />
              </button>
            </div>
            <ul className="stack trip-list">
              {trips.map((trip) => (
                <li key={trip.id}>
                  <div className="list-row trip-row">
                    <span className="trip-main">
                      <span className="trip-name">{trip.destination}</span>
                      <span className="muted">
                        {formatTripDates(trip.startDate, trip.endDate)} · {trip.days}{' '}
                        {trip.days === 1 ? 'day' : 'days'}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {panelOpen && <NewTripPanel onCreate={create} onCancel={() => setPanelOpen(false)} />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
