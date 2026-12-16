import { useCallback, useEffect, useState } from 'react'
import { fetchOrganizations } from './api'
import type { Organization } from './api'

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; rows: Organization[] }

export default function OrganizationsPage({ accessToken }: { accessToken: string }) {
  const [state, setState] = useState<State>({ kind: 'loading' })

  const load = useCallback(() => {
    setState({ kind: 'loading' })
    fetchOrganizations(accessToken).then(
      (rows) => setState({ kind: 'ready', rows }),
      () => setState({ kind: 'error' }),
    )
  }, [accessToken])

  useEffect(load, [load])

  return (
    <div className="stack">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li aria-current="page">Organizations</li>
        </ol>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Organizations</h1>
      </div>

      {state.kind === 'loading' && (
        <div className="stack-sm" aria-busy="true">
          <div className="skeleton" style={{ height: 'var(--density-row-height)' }} />
          <div className="skeleton" style={{ height: 'var(--density-row-height)' }} />
          <div className="skeleton" style={{ height: 'var(--density-row-height)' }} />
        </div>
      )}

      {state.kind === 'error' && (
        <div className="alert alert-danger" role="alert">
          <div className="stack-sm">
            <strong>Organizations didn't load</strong>
            <span>Something went wrong on our side. Try again in a moment.</span>
            <div>
              <button className="btn btn-secondary" type="button" onClick={load}>
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {state.kind === 'ready' && state.rows.length === 0 && (
        <div className="empty-state">
          <p>No organizations to show. Organizations you can access appear here.</p>
        </div>
      )}

      {state.kind === 'ready' && state.rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <caption className="muted-text" style={{ textAlign: 'left' }}>
              {state.rows.length} {state.rows.length === 1 ? 'organization' : 'organizations'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Organization</th>
                <th scope="col">Address</th>
                <th scope="col">Admin</th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((o) => (
                <tr key={o.id}>
                  <td>{o.name}</td>
                  <td>{o.address}</td>
                  <td>{o.admin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
