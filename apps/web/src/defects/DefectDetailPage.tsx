import { useCallback, useEffect, useState } from 'react'
import { Defect, Priority, Severity, getDefect } from './defects-api'
import Icon from './Icon'

const SEVERITY_BADGE: Record<Severity, string> = {
  Critical: 'badge-danger',
  Major: 'badge-warning',
  Minor: 'badge-info',
  Trivial: '',
}
const PRIORITY_BADGE: Record<Priority, string> = {
  Critical: 'badge-danger',
  High: 'badge-danger',
  Medium: 'badge-warning',
  Low: '',
}

function Rating<T extends string>({ value, badges }: { value: T | null; badges: Record<T, string> }) {
  if (!value) return <span className="not-set">Not set</span>
  return <span className={`badge ${badges[value]}`}>{value}</span>
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export default function DefectDetailPage({ id, toast }: { id: string; toast?: string }) {
  const [defect, setDefect] = useState<Defect>()
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setDefect(undefined)
    setFailed(false)
    getDefect(id).then(setDefect, () => setFailed(true))
  }, [id])

  useEffect(load, [load])

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Boards</li>
              <li>Defects</li>
              <li aria-current="page">{id}</li>
            </ol>
          </nav>
          {defect && (
            <>
              <h1 className="title-wrap">{defect.title}</h1>
              <p className="text-muted">
                <span className="id-mono">{defect.id}</span> reported by {defect.reporter} on{' '}
                {formatDate(defect.reportedAt)}
              </p>
            </>
          )}
        </div>
        {defect && (
          <div className="page-actions">
            <a className="btn btn-secondary" href={`#/defects/${id}/edit`} role="button">
              Edit defect
            </a>
          </div>
        )}
      </div>

      <div className="page-body">
        {failed && (
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>We could not open this defect</strong>
              <p>The details did not load. Your changes are stored; try opening it again.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
              Try again
            </button>
          </div>
        )}
        {!failed && !defect && (
          <div className="card stack" aria-busy="true">
            <div className="defect-facts">
              <span className="skeleton" />
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
            <hr className="divider" />
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        )}
        {defect && (
          <div className="card stack">
            <dl className="defect-facts">
              <div>
                <dt>Project / component</dt>
                <dd>{defect.component}</dd>
              </div>
              <div>
                <dt>Severity</dt>
                <dd>
                  <Rating value={defect.severity} badges={SEVERITY_BADGE} />
                </dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>
                  <Rating value={defect.priority} badges={PRIORITY_BADGE} />
                </dd>
              </div>
            </dl>
            <hr className="divider" />
            <div className="stack stack-sm">
              <h2 className="text-xl">Description</h2>
              <p className="defect-body">{defect.description}</p>
            </div>
          </div>
        )}
      </div>
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
