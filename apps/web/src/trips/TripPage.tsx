import { useEffect, useState } from 'react'
import { AddActivityDialog } from './AddActivityDialog'
import { addActivity } from './api'
import { Icon } from './Icon'
import type { ActivityKind, AddActivityInput, Trip } from './types'
import { useTrip } from './useTrip'

type Filter = { id: string; label: string; kind: ActivityKind | null }

const FILTERS: Filter[] = [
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

const euro = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

const TOAST_MS = 4000

export default function TripPage({ tripId }: { tripId: string }) {
  const { status, trip, reload, appendActivity } = useTrip(tripId)
  const [filterId, setFilterId] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const handleReload = () => {
    setDialogOpen(false)
    reload()
  }

  if (status === 'loading' || (status === 'ready' && !trip)) {
    return (
      <div className="page">
        <div className="days-scroll" aria-busy="true">
          <div className="kanban">
            {[2, 1, 2, 1].map((cards, i) => (
              <div className="kanban-col day-col" key={i}>
                <div className="skeleton skeleton-line" />
                {Array.from({ length: cards }, (_, j) => (
                  <div className="skeleton skeleton-card" key={j} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (status === 'error' || !trip) {
    return (
      <div className="page">
        <div className="alert alert-danger" role="alert">
          <div className="stack-sm">
            <strong>We could not load this trip</strong>
            <span>Your plans are safe. Check your connection and try again.</span>
            <div>
              <button className="btn btn-secondary btn-sm" type="button" onClick={handleReload}>
                Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const kind = FILTERS.find((f) => f.id === filterId)?.kind ?? null
  const total = trip.days.reduce((n, d) => n + d.activities.length, 0)
  const shown = trip.days.map((d) => ({
    ...d,
    activities: kind ? d.activities.filter((a) => a.kind === kind) : d.activities,
  }))
  const shownCount = shown.reduce((n, d) => n + d.activities.length, 0)
  const percentSpent = Math.min(100, Math.round((trip.spent / trip.budget) * 100))

  const share = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {})
    setToast(`Link to ${trip.name} copied`)
  }

  const submit = async (input: AddActivityInput) => {
    const created = await addActivity(trip.id, input)
    appendActivity(input.dayIndex, created)
    setDialogOpen(false)
    setToast(`Activity added to Day ${input.dayIndex + 1}`)
  }

  return (
    <div className="page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>Boards</li>
          <li>Trips</li>
          <li aria-current="page">{trip.name}</li>
        </ol>
      </nav>
      <header className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">{trip.name}</h1>
          <p className="text-muted">
            {trip.dates}, {trip.travellers.length} travellers: {trip.travellers.join(' and ')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" type="button" onClick={share}>
            <Icon name="users" />
            Share trip
          </button>
          <button className="btn btn-primary" type="button" onClick={() => setDialogOpen(true)}>
            <Icon name="plus" />
            Add activity
          </button>
        </div>
      </header>

      <div className="page-body stack">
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
            <span className="stat-label">Spent of {euro.format(trip.budget)}</span>
            <span className="stat-value">{euro.format(trip.spent)}</span>
            <div
              className="progress"
              role="progressbar"
              aria-label="Budget used"
              aria-valuenow={percentSpent}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ '--progress': `${percentSpent}%` } as React.CSSProperties}
            >
              <span />
            </div>
          </div>
        </div>

        {total === 0 ? (
          <div className="empty-state">
            <h2 className="text-xl font-semibold">No activities planned yet</h2>
            <p className="text-muted">
              Add flights, stays, sights and meals, and they appear here day by day.
            </p>
            <button className="btn btn-primary" type="button" onClick={() => setDialogOpen(true)}>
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

            <div className="days-scroll">
              <div className="kanban">
                {shown.map((day) => (
                  <DayColumn key={day.label} day={day} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {dialogOpen && (
        <AddActivityDialog
          days={trip.days}
          onSubmit={submit}
          onClose={() => setDialogOpen(false)}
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

function DayColumn({ day }: { day: Trip['days'][number] }) {
  return (
    <section className="kanban-col day-col" aria-label={day.label}>
      <div className="col-head">
        <h2 className="text-lg font-semibold">{day.label}</h2>
        <span className="text-sm text-muted">{day.date}</span>
      </div>
      <div className="day-list">
        {day.activities.length === 0 ? (
          <p className="text-muted text-sm">Nothing planned. Add an activity for this day.</p>
        ) : (
          day.activities.map((a) => (
            <article className="card activity" key={a.id}>
              <div className="activity-meta">
                <span className={`badge ${BADGE[a.kind]}`}>{a.kind}</span>
                {a.done && <span className="badge badge-success">Done</span>}
              </div>
              <strong className="wrap">{a.name}</strong>
              <div className="activity-meta text-sm text-muted">
                <Icon name="clock" />
                <span>{a.time}</span>
                {a.cost > 0 && (
                  <>
                    <Icon name="tag" />
                    <span>{euro.format(a.cost)}</span>
                  </>
                )}
                <span className="text-faint">{a.id}</span>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  )
}
