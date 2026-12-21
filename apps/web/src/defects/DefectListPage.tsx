import { useEffect, useState } from 'react'
import Icon from './Icon'
import SearchBox from './SearchBox'
import { type DefectListItem, listDefects } from './defects-api'

const SEARCH_DEBOUNCE_MS = 250
const STATUSES = ['Open', 'Closed']

export default function DefectListPage() {
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [status, setStatus] = useState('')
  const [defects, setDefects] = useState<DefectListItem[]>()
  const [failed, setFailed] = useState(false)

  // Results follow typing without Enter, one request per pause rather than per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [q])

  // Aborting the superseded request means a slow earlier response never overwrites a later one.
  useEffect(() => {
    const controller = new AbortController()
    setDefects(undefined)
    setFailed(false)
    listDefects({ q: debouncedQ, status }, controller.signal)
      .then((found) => {
        if (!controller.signal.aborted) setDefects(found)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [debouncedQ, status])

  const searching = debouncedQ.trim() !== ''

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-title">
          <h1>Defects</h1>
        </div>
      </header>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} />
        <label className="toolbar-field">
          <span className="text-muted">Status</span>
          <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="page-body" aria-live="polite">
        {failed ? (
          <div className="alert alert-danger" role="alert">
            Defects could not be loaded.
          </div>
        ) : !defects ? (
          <div className="skeleton" role="status" aria-label="Loading defects" />
        ) : defects.length === 0 ? (
          <div className="empty-state">
            <Icon name="search" />
            {searching ? (
              <>
                <h3>No defects match "{debouncedQ.trim()}"</h3>
                <p>Check the spelling or try fewer words.</p>
                <button className="btn btn-secondary" type="button" onClick={() => setQ('')}>
                  Clear search
                </button>
              </>
            ) : (
              <>
                <h3>No defects</h3>
                <p>Nothing fits the current filter.</p>
              </>
            )}
          </div>
        ) : (
          <ul className="card card-flush">
            {defects.map((d) => (
              <li className="list-row" key={d.id}>
                <span className="id-mono">{d.id}</span>
                <a href={`/defects/${encodeURIComponent(d.id)}`}>{d.title}</a>
                {d.status && <span className="badge">{d.status}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
