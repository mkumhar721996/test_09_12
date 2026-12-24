import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import iconsUrl from '../../design/icons.svg'
import AddActivityDialog from './AddActivityDialog'
import { formatEuro } from './format-euro'
import { addActivity, fetchTrip } from './trip-api'
import type { ActivityKind, NewActivityInput, Trip } from './trip.types'

type LoadState = { status: 'loading' } | { status: 'loaded'; trip: Trip } | { status: 'error' }

const TOAST_MS = 4000

const FILTERS: { id: string; label: string; kind: ActivityKind | null }[] = [
  { id: 'all', label: 'All', kind: null },
  { id: 'sight', label: 'Sights', kind: 'Sight' },
  { id: 'food', label: 'Food', kind: 'Food' },
  { id: 'transport', label: 'Transport', kind: 'Transport' },
]

const BADGE: Record<ActivityKind, string> = {
  Flight: 'badge-info',
  Stay: 'badge-primary',
  Sight: 'badge-success',
  Food: 'badge-warning',
  Transport: '',
}

function Icon({ name }: { name: 'users' | 'plus' | 'clock' | 'tag' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${iconsUrl}#i-${name}`} />
    </svg>
  )
}

function LoadingBoard() {
  return (
    <div className="days-scroll" aria-busy="true">
      <div className="kanban">
        {[2, 1, 2].map((cards, i) => (
          <div key={i} className="kanban-col day-col">
            <div className="skeleton skeleton-line" />
            {Array.from({ length: cards }, (_, c) => (
              <div key={c} className="skeleton skeleton-card" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TripItineraryPage({ id }: { id: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filterId, setFilterId] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    fetchTrip(id).then(
      (trip) => !cancelled && setState({ status: 'loaded', trip }),
      () => !cancelled && setState({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  const openerRef = useRef<HTMLElement | null>(null)

  function openDialog(e: MouseEvent<HTMLElement>) {
    openerRef.current = e.currentTarget
    setDialogOpen(true)
  }

  const headerAddRef = useRef<HTMLButtonElement | null>(null)

  // Focus returns to whatever opened the dialog once it has closed; if that opener is gone
  // (the empty-state button disappears after the first add), the header button takes it.
  useEffect(() => {
    if (dialogOpen || !openerRef.current) return
    if (openerRef.current.isConnected) openerRef.current.focus()
    else headerAddRef.current?.focus()
  }, [dialogOpen])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  async function onAdd(input: NewActivityInput) {
    if (state.status !== 'loaded') return
    const activity = await addActivity(state.trip.id, input)
    setState((current) =>
      current.status === 'loaded'
        ? {
            status: 'loaded',
            trip: {
              ...current.trip,
              days: current.trip.days.map((day, i) =>
                i === input.dayIndex ? { ...day, activities: [...day.activities, activity] } : day,
              ),
            },
          }
        : current,
    )
    setDialogOpen(false)
    setToast(`Activity added to Day ${input.dayIndex + 1}`)
  }

  const trip = state.status === 'loaded' ? state.trip : undefined
  const title = trip?.name ?? 'Trip itinerary'
  const total = trip ? trip.days.reduce((n, day) => n + day.activities.length, 0) : 0
  const kind = FILTERS.find((f) => f.id === filterId)?.kind ?? null
  const shownDays = trip
    ? trip.days.map((day) => ({ ...day, shown: day.activities.filter((a) => !kind || a.kind === kind) }))
    : []
  const shownCount = shownDays.reduce((n, day) => n + day.shown.length, 0)
  const percent = trip && trip.budget > 0 ? Math.min(100, Math.round((trip.spent / trip.budget) * 100)) : 0

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>Trips</li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <header className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">{title}</h1>
          {trip && (
            <p className="text-muted">
              {trip.dates}, {trip.travellers.length} {trip.travellers.length === 1 ? 'traveller' : 'travellers'}:{' '}
              {trip.travellers.join(' and ')}
            </p>
          )}
        </div>
        {trip && (
          <div className="page-actions">
            <button className="btn btn-secondary" type="button" onClick={() => setToast(`Link to ${trip.name} copied`)}>
              <Icon name="users" />
              Share trip
            </button>
            <button ref={headerAddRef} className="btn btn-primary" type="button" onClick={openDialog}>
              <Icon name="plus" />
              Add activity
            </button>
          </div>
        )}
      </header>

      <div className="page-body stack">
        {state.status === 'loading' && <LoadingBoard />}

        {state.status === 'error' && (
          <div className="alert alert-danger" role="alert">
            <div className="stack-sm">
              <strong>We could not load this trip</strong>
              <span>Your plans are safe. Check your connection and try again.</span>
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {trip && (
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
                <span className="stat-label">Spent of {formatEuro(trip.budget)}</span>
                <span className="stat-value">{formatEuro(trip.spent)}</span>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label="Budget used"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${percent}%` }} />
                </div>
              </div>
            </div>

            {total === 0 ? (
              <div className="empty-state">
                <h2 className="text-xl font-semibold">No activities planned yet</h2>
                <p className="text-muted">Add flights, stays, sights and meals, and they appear here day by day.</p>
                <button className="btn btn-primary" type="button" onClick={openDialog}>
                  <Icon name="plus" />
                  Add an activity
                </button>
              </div>
            ) : (
              <>
                <div className="toolbar">
                  <div className="cluster">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        className="chip"
                        type="button"
                        aria-pressed={f.id === filterId}
                        onClick={() => setFilterId(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="toolbar-spacer" />
                  <span className="text-muted text-sm" role="status">
                    {shownCount} {shownCount === 1 ? 'activity' : 'activities'}
                  </span>
                </div>

                <div className="days-scroll" tabIndex={0} role="region" aria-label="Trip days, scroll sideways for more">
                  <div className="kanban">
                    {shownDays.map((day) => (
                      <section key={day.label} className="kanban-col day-col" aria-label={day.label}>
                        <div className="col-head">
                          <h2 className="text-lg font-semibold">{day.label}</h2>
                          <span className="text-sm text-muted">{day.date}</span>
                        </div>
                        <div className="day-list">
                          {day.shown.length === 0 ? (
                            <p className="text-muted text-sm">Nothing planned. Add an activity for this day.</p>
                          ) : (
                            day.shown.map((a) => (
                              <article key={a.id} className="card activity">
                                <div className="activity-meta">
                                  <span className={`badge ${BADGE[a.kind]}`}>{a.kind}</span>
                                  {a.done && <span className="badge badge-success">Done</span>}
                                </div>
                                <strong className="wrap">{a.title}</strong>
                                <div className="activity-meta text-sm text-muted">
                                  <Icon name="clock" />
                                  <span>{a.time}</span>
                                  {a.cost > 0 && (
                                    <>
                                      <Icon name="tag" />
                                      <span>{formatEuro(a.cost)}</span>
                                    </>
                                  )}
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
          </>
        )}
      </div>

      {trip && dialogOpen && (
        <AddActivityDialog days={trip.days} onClose={() => setDialogOpen(false)} onAdd={onAdd} />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
