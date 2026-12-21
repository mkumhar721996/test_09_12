import { CSSProperties, useEffect, useState } from 'react'
import AddActivityDialog from './AddActivityDialog'
import TripIcon from './TripIcon'
import {
  Activity,
  ActivityKind,
  budgetShare,
  countLabel,
  filterByKind,
  formatEur,
  KindFilter,
  sortByTime,
  spentOf,
  Trip,
} from './trip-model'
import { addActivity, getTrip, NewActivityInput, setActivityDone } from './trips-api'

const TOAST_MS = 4000

const FILTERS: { id: KindFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Sight', label: 'Sights' },
  { id: 'Food', label: 'Food' },
  { id: 'Transport', label: 'Transport' },
  { id: 'Flight', label: 'Flight' },
  { id: 'Stay', label: 'Stay' },
]

const KIND_BADGE: Record<ActivityKind, string> = {
  Flight: 'badge-info',
  Stay: 'badge-primary',
  Sight: 'badge-success',
  Food: 'badge-warning',
  Transport: '',
}

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; trip: Trip }

function Skeletons() {
  return (
    <div className="days-scroll" aria-busy="true">
      <div className="kanban">
        {[2, 1, 2].map((cards, col) => (
          <div className="kanban-col day-col" key={col}>
            <div className="skeleton skeleton-title" />
            {Array.from({ length: cards }, (_, i) => (
              <div className="skeleton skeleton-card" key={i} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TripItineraryPage({ id }: { id: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filter, setFilter] = useState<KindFilter>('all')
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    let current = true
    getTrip(id).then(
      (trip) => current && setLoad({ state: 'ready', trip }),
      () => current && setLoad({ state: 'error' }),
    )
    return () => {
      current = false
    }
  }, [id, attempt])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const retry = () => {
    setLoad({ state: 'loading' })
    setAttempt((n) => n + 1)
  }

  const replaceActivity = (updated: Activity) =>
    setLoad((prev) =>
      prev.state !== 'ready'
        ? prev
        : {
            state: 'ready',
            trip: {
              ...prev.trip,
              days: prev.trip.days.map((day) => ({
                ...day,
                activities: day.activities.map((a) => (a.id === updated.id ? updated : a)),
              })),
            },
          },
    )

  async function toggleDone(activity: Activity) {
    try {
      replaceActivity(await setActivityDone(id, activity.id, !activity.done))
    } catch {
      setToast('We could not update this activity. Try again.')
    }
  }

  async function submitActivity(trip: Trip, input: NewActivityInput) {
    const created = await addActivity(id, input)
    const day = trip.days.find((d) => d.index === input.dayIndex)
    setLoad({
      state: 'ready',
      trip: {
        ...trip,
        days: trip.days.map((d) => (d.index === input.dayIndex ? { ...d, activities: [...d.activities, created] } : d)),
      },
    })
    setAdding(false)
    setToast(`Activity added to ${day?.label ?? 'the trip'}`)
  }

  function share(trip: Trip) {
    // Copying is best effort: the notice shows either way.
    navigator.clipboard?.writeText(window.location.href).catch(() => {})
    setToast(`Link to ${trip.name} copied`)
  }

  if (load.state === 'loading') {
    return (
      <div className="page">
        <div className="page-body stack">
          <Skeletons />
        </div>
      </div>
    )
  }

  if (load.state === 'error') {
    return (
      <div className="page">
        <div className="page-body stack">
          <div className="alert alert-danger" role="alert">
            <div className="stack-sm">
              <strong>We could not load this trip</strong>
              <span>Your plans are safe. Check your connection and try again.</span>
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={retry}>
                  Try again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const { trip } = load
  const total = trip.days.reduce((n, d) => n + d.activities.length, 0)
  const shownDays = filterByKind(trip.days, filter)
  const shown = shownDays.reduce((n, d) => n + d.activities.length, 0)
  const spent = spentOf(trip.days)
  const share100 = budgetShare(spent, trip.budget)
  const travellers = `${trip.travellers.length} traveller${trip.travellers.length === 1 ? '' : 's'}`

  return (
    <div className="page">
      <header className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">{trip.name}</h1>
          <p className="text-muted">
            {trip.dates}, {travellers}: {trip.travellers.join(' and ')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" type="button" onClick={() => share(trip)}>
            <TripIcon name="users" />
            Share trip
          </button>
          <button className="btn btn-primary" type="button" onClick={() => setAdding(true)}>
            <TripIcon name="plus" />
            Add activity
          </button>
        </div>
      </header>

      <div className="page-body stack">
        {total === 0 ? (
          <div className="empty-state">
            <h2 className="text-xl font-semibold">No activities planned yet</h2>
            <p className="text-muted">Add flights, stays, sights and meals, and they appear here day by day.</p>
            <button className="btn btn-primary" type="button" onClick={() => setAdding(true)}>
              <TripIcon name="plus" />
              Add an activity
            </button>
          </div>
        ) : (
          <>
            <div className="trip-summary">
              <div className="card stat">
                <span className="stat-label">Days</span>
                <span className="stat-value">{trip.days.length}</span>
              </div>
              <div className="card stat">
                <span className="stat-label">Activities</span>
                <span className="stat-value">{total}</span>
              </div>
              <div className="card stat">
                <span className="stat-label">Spent of {formatEur(trip.budget)}</span>
                <span className="stat-value">{formatEur(spent)}</span>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label="Budget used"
                  aria-valuenow={share100}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{ '--progress': `${share100}%` } as CSSProperties}
                >
                  <span />
                </div>
              </div>
            </div>

            <div className="toolbar">
              <div className="cluster">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    className="chip"
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="toolbar-spacer" />
              <span className="text-muted text-sm" role="status">
                {countLabel(shown)}
              </span>
            </div>

            <div className="days-scroll" tabIndex={0} role="region" aria-label="Trip days, scroll sideways for more">
              <div className="kanban">
                {shownDays.map((day) => (
                  <section className="kanban-col day-col" key={day.index} aria-label={day.label}>
                    <div className="col-head">
                      <h2 className="text-lg font-semibold">{day.label}</h2>
                      <span className="text-sm text-muted">{day.date}</span>
                    </div>
                    <div className="day-list">
                      {day.activities.length === 0 ? (
                        <p className="text-muted text-sm">Nothing planned. Add an activity for this day.</p>
                      ) : (
                        sortByTime(day.activities).map((a) => (
                          <article className="card activity" key={a.id}>
                            <div className="activity-meta">
                              <span className={`badge ${KIND_BADGE[a.kind]}`}>{a.kind}</span>
                              {a.done && <span className="badge badge-success">Done</span>}
                            </div>
                            <h3 className="wrap">{a.title}</h3>
                            <div className="activity-meta text-sm text-muted">
                              <TripIcon name="clock" />
                              <span>{a.time}</span>
                              {a.costEur > 0 && (
                                <>
                                  <TripIcon name="tag" />
                                  <span>{formatEur(a.costEur)}</span>
                                </>
                              )}
                            </div>
                            <div>
                              <button
                                className="btn btn-secondary btn-sm"
                                type="button"
                                aria-pressed={a.done}
                                onClick={() => toggleDone(a)}
                              >
                                Done
                              </button>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {adding && (
        <AddActivityDialog
          days={trip.days}
          onCancel={() => setAdding(false)}
          onSubmit={(input) => submitActivity(trip, input)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
