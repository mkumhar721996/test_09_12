import { useCallback, useEffect, useState } from 'react'
import { fetchDirectReports, type TeamMember } from '../api/team'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; members: TeamMember[] }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

const personStyle = { display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }
const nameStyle = { fontWeight: 'var(--font-weight-medium)', overflowWrap: 'anywhere' as const }
const cellStyle = { fontSize: 'var(--font-size-md)', overflowWrap: 'anywhere' as const }

export default function MyTeamPage() {
  const [state, setState] = useState<State>({ status: 'loading' })

  const load = useCallback(() => {
    setState({ status: 'loading' })
    fetchDirectReports().then(
      (members) => setState({ status: 'ready', members }),
      () => setState({ status: 'error' }),
    )
  }, [])

  useEffect(load, [load])

  return (
    <main className="app-content">
      <div className="page" data-layout="table">
        <div
          style={{
            color: 'var(--color-fg-muted)',
            fontSize: 'var(--font-size-sm)',
            marginBottom: 'var(--space-1)',
          }}
        >
          Settings / My team
        </div>
        <div className="page-header">
          <div>
            <h1 className="page-title">My team</h1>
            <p className="text-muted">The people who report directly to you.</p>
          </div>
        </div>
        <div className="page-body">
          {state.status === 'loading' && (
            <section aria-busy="true">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="skeleton"
                  style={{ height: 'var(--density-row-height)', marginBottom: 'var(--space-1)' }}
                />
              ))}
            </section>
          )}
          {state.status === 'error' && (
            <div className="alert alert-danger" role="alert">
              <strong>We couldn't load your team.</strong> Nothing has been changed. Check your
              connection and try again.
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={load}>
                  Try again
                </button>
              </div>
            </div>
          )}
          {state.status === 'ready' && state.members.length === 0 && (
            <div className="empty-state">
              <h2 className="text-xl">No direct reports assigned</h2>
              <p className="text-muted">
                No one reports to you yet. When HR assigns you as someone's manager, they appear
                here.
              </p>
            </div>
          )}
          {state.status === 'ready' && state.members.length > 0 && (
            <section>
              <div className="toolbar">
                <span className="text-muted" role="status">
                  {state.members.length} direct {state.members.length === 1 ? 'report' : 'reports'}
                </span>
              </div>
              <div className="table-wrap">
                <table className="table" aria-label="Your direct reports">
                  <thead>
                    <tr>
                      <th scope="col" style={cellStyle}>Name</th>
                      <th scope="col" style={cellStyle}>Job title</th>
                      <th scope="col" style={cellStyle}>Employment type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.members.map((member) => (
                      <tr key={member.id}>
                        <td style={cellStyle}>
                          <span style={personStyle}>
                            <span className="avatar" aria-hidden="true">
                              {initials(member.name)}
                            </span>
                            <strong style={nameStyle}>{member.name}</strong>
                          </span>
                        </td>
                        <td style={cellStyle}>{member.jobTitle}</td>
                        <td style={cellStyle}>
                          <span className="badge">{member.employmentType}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-muted" style={{ marginTop: 'var(--space-2)' }}>
                Only people who report directly to you are listed. People who report to your team
                members, employees of other managers and people who have left are not shown.
              </p>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
