import { useCallback, useEffect, useState } from 'react'
import { Defect, getDefect, Priority, Severity } from './defects-api'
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

function Rating<T extends string>({ value, colours }: { value: T | null; colours: Record<T, string> }) {
  if (!value) return <span className="not-set">Not set</span>
  return <span className={`badge ${colours[value]}`}>{value}</span>
}

export default function DefectDetailPage({ id }: { id: string }) {
  const [defect, setDefect] = useState<Defect>()
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    setDefect(undefined)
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
          <h1 className="title-wrap">{defect ? defect.title : 'Defect'}</h1>
          {defect && (
            <p className="text-muted">
              <span className="id-mono">{defect.id}</span> reported by {defect.reporter} on {defect.reportedAt}
            </p>
          )}
        </div>
        {defect && (
          <div className="page-actions">
            <a className="btn btn-secondary" href={`#/defects/${encodeURIComponent(id)}/edit`}>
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
                  <Rating value={defect.severity} colours={SEVERITY_BADGE} />
                </dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>
                  <Rating value={defect.priority} colours={PRIORITY_BADGE} />
                </dd>
              </div>
            </dl>
            <hr className="divider" />
            <div className="stack-sm stack">
              <h2 className="text-xl">Description</h2>
              <p className="defect-body">{defect.description}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
