import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchOrganizations, type OrganizationSummary } from '../api/organizations'
import OrganizationDetailPanel from '../components/OrganizationDetailPanel'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; organizations: OrganizationSummary[] }

export default function OrganizationsPage({
  selectedId,
  onSelect,
  onClose,
}: {
  selectedId: string | null
  onSelect: (id: string) => void
  onClose: () => void
}) {
  const [state, setState] = useState<State>({ status: 'loading' })

  const openers = useRef(new Map<string, HTMLButtonElement>())
  const latestRequest = useRef(0)

  const load = useCallback(() => {
    const request = ++latestRequest.current
    setState({ status: 'loading' })
    fetchOrganizations().then(
      (organizations) => request === latestRequest.current && setState({ status: 'ready', organizations }),
      () => request === latestRequest.current && setState({ status: 'error' }),
    )
  }, [])

  // Closing the panel returns focus to the "..." button that opened it.
  const closePanel = (id: string) => {
    onClose()
    openers.current.get(id)?.focus()
  }

  useEffect(() => {
    load()
    // Invalidate in-flight requests on unmount so late results are dropped.
    return () => {
      latestRequest.current++
    }
  }, [load])

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Organizations</h1>
      </div>
      <div className="page-body">
        {state.status === 'loading' && (
          <div className="card card-flush" role="status" aria-busy="true" aria-label="Loading organizations">
            <div className="flush-pad">
              <p className="muted-text">Loading organizations…</p>
              <div className="skeleton sk-row" />
              <div className="skeleton sk-row" />
              <div className="skeleton sk-row" />
            </div>
          </div>
        )}
        {state.status === 'error' && (
          <div className="card stack" role="alert">
            <p className="reset-margin">We could not load organizations. Try again in a moment.</p>
            <div>
              <button className="btn btn-secondary" type="button" onClick={load}>
                Try again
              </button>
            </div>
          </div>
        )}
        {state.status === 'ready' && state.organizations.length === 0 && (
          <div className="card">
            <div className="empty-state">
              <h2>No organizations</h2>
              <p className="reset-margin">There are no organizations to show for your role right now.</p>
            </div>
          </div>
        )}
        {state.status === 'ready' && state.organizations.length > 0 && (
          <div className="stack">
            <p className="muted-text reset-margin" role="status">
              {state.organizations.length === 1 ? '1 organization' : `${state.organizations.length} organizations`}
            </p>
            <div className="card card-flush">
              <ul className="org-list">
                {state.organizations.map((org) => {
                  const open = org.id === selectedId
                  return (
                    <li key={org.id} className="list-row org-row" aria-current={open ? 'true' : undefined}>
                      <span className="org-name">{org.name}</span>
                      <button
                        ref={(el) => {
                          if (el) openers.current.set(org.id, el)
                          else openers.current.delete(org.id)
                        }}
                        className="btn btn-ghost btn-icon"
                        type="button"
                        aria-label={open ? 'Close details' : `Open details for ${org.name}`}
                        title={open ? 'Close details' : 'Open details'}
                        onClick={() => (open ? closePanel(org.id) : onSelect(org.id))}
                      >
                        ...
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            {state.organizations.map(
              (org) =>
                org.id === selectedId && <OrganizationDetailPanel key={org.id} organization={org} onClose={() => closePanel(org.id)} />,
            )}
          </div>
        )}
      </div>
    </div>
  )
}
