import { useCallback, useEffect, useState } from 'react'
import { navigate } from '../navigate'
import type { Defect } from './defects-api'
import Icon from './Icon'
import { listDefects } from './log-defect-api'
import './log-defect.css'

const REFRESH_MS = 15_000

const formatLogged = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const NotSet = () => <span className="muted">Not set</span>

function LogButton() {
  return (
    <button className="btn btn-primary" type="button" onClick={() => navigate('/defects/new')}>
      <Icon name="plus" />
      Log a defect
    </button>
  )
}

export default function DefectListPage({ justLogged }: { justLogged?: Defect }) {
  const [defects, setDefects] = useState<Defect[]>()
  const [failed, setFailed] = useState(false)

  // A refresh that fails keeps the rows already shown; only the first load shows the error state.
  const load = useCallback(async () => {
    try {
      setDefects(await listDefects())
      setFailed(false)
    } catch {
      setDefects((current) => {
        if (!current) setFailed(true)
        return current
      })
    }
  }, [])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load()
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
          <h1>Defects</h1>
        </div>
        <div className="page-actions">
          <LogButton />
        </div>
      </div>

      <div className="page-body">
        {justLogged && (
          <div className="alert alert-success" role="status">
            <div>
              <strong>{justLogged.displayId ?? justLogged.id} logged.</strong> Reporter is {justLogged.reporter}.
              Severity and priority are not set yet; a tester will set them.
            </div>
          </div>
        )}

        {failed ? (
          <>
            <div className="alert alert-danger" role="alert">
              <div>
                <strong>We couldn't load the defect list.</strong> Your connection may have dropped. Defects you
                logged are saved.
              </div>
            </div>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                setFailed(false)
                void load()
              }}
            >
              Retry
            </button>
          </>
        ) : !defects ? (
          <div aria-busy="true">
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <div className="sk-row skeleton" />
            <p className="muted" role="status">
              Loading defects…
            </p>
          </div>
        ) : defects.length === 0 ? (
          <div className="empty-state">
            <h3>No defects logged yet</h3>
            <p>Defects you and your team log appear here, newest first.</p>
            <LogButton />
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption className="muted">{defects.length} defects, newest first</caption>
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
                {defects.map((d) => {
                  const isNew = d.id === justLogged?.id
                  return (
                    <tr key={d.id} className={isNew ? 'row-new' : undefined}>
                      <td className="mono">{d.displayId ?? d.id}</td>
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
                      <td>{d.severity ?? <NotSet />}</td>
                      <td>{d.priority ?? <NotSet />}</td>
                      <td>{formatLogged(d.reportedAt)}</td>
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
