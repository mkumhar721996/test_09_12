import { useCallback, useEffect, useState } from 'react'
import { navigate } from '../navigate'
import type { Defect } from './defects-api'
import Icon from './Icon'
import { listDefects } from './log-defect-api'
import './log-defect.css'

const REFRESH_MS = 15_000

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; defects: Defect[] }

const muted = { color: 'var(--color-fg-muted)' }
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const goTo = (path: string) => () => navigate(path)

function LogButton() {
  return (
    <button type="button" className="btn btn-primary" onClick={goTo('/defects/new')}>
      <Icon name="plus" />
      Log a defect
    </button>
  )
}

/** `logged` is the defect the person has just logged; it gets the success banner and a New badge. */
export default function DefectListPage({ logged }: { logged?: Defect }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  // A refetch keeps the rows on screen; only a failed first load shows the error state.
  const load = useCallback(() => {
    listDefects().then(
      (defects) => setState({ status: 'loaded', defects }),
      () => setState((current) => (current.status === 'loaded' ? current : { status: 'error' })),
    )
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Boards</li>
              <li aria-current="page">Defects</li>
            </ol>
          </nav>
          <h1 className="page-title" style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-heading)', margin: 0 }}>
            Defects
          </h1>
        </div>
        <div className="page-actions">
          <LogButton />
        </div>
      </div>
      <div className="page-body">
        {logged && (
          <div className="alert alert-success" role="status">
            <div>
              <strong>{logged.displayId} logged.</strong> Reporter is {logged.reporter}. Severity and priority are not set yet; a tester
              will set them.
            </div>
          </div>
        )}
        {state.status === 'loading' && (
          <div>
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <p style={muted} role="status">
              Loading defects…
            </p>
          </div>
        )}
        {state.status === 'error' && (
          <div>
            <div className="alert alert-danger" role="alert">
              <div>
                <strong>We couldn't load the defect list.</strong> Your connection may have dropped. Defects you logged are saved.
              </div>
            </div>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Retry
            </button>
          </div>
        )}
        {state.status === 'loaded' && state.defects.length === 0 && (
          <div className="empty-state">
            <h3>No defects logged yet</h3>
            <p>Defects you and your team log appear here, newest first.</p>
            <LogButton />
          </div>
        )}
        {state.status === 'loaded' && state.defects.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <caption style={{ ...muted, textAlign: 'left', padding: 'var(--space-1) var(--density-padding)', fontSize: 'var(--font-size-sm)' }}>
                {state.defects.length} defects, newest first
              </caption>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Component</th>
                  <th>Reporter</th>
                  <th>Severity</th>
                  <th>Priority</th>
                  <th>Logged</th>
                </tr>
              </thead>
              <tbody>
                {state.defects.map((d) => {
                  const isNew = d.id === logged?.id
                  return (
                    <tr key={d.id} className={isNew ? 'row-new' : undefined}>
                      <td style={{ fontFamily: 'var(--font-family-mono)' }}>{d.displayId ?? d.id}</td>
                      <td>
                        <a
                          href={`/defects/${encodeURIComponent(d.id)}`}
                          onClick={(e) => {
                            e.preventDefault()
                            navigate(`/defects/${encodeURIComponent(d.id)}`)
                          }}
                        >
                          {d.title}
                        </a>
                        {isNew && <> <span className="badge badge-primary">New</span></>}
                      </td>
                      <td>{d.project}</td>
                      <td>{d.component}</td>
                      <td>{d.reporter}</td>
                      <td>{d.severity ?? <span style={muted}>Not set</span>}</td>
                      <td>{d.priority ?? <span style={muted}>Not set</span>}</td>
                      <td>{formatDate(d.reportedAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
