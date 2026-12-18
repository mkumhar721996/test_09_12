import { useEffect, useState } from 'react'
import iconsUrl from '../../design/icons.svg'
import { DefectNotFoundError, fetchDefect } from './defect-api'
import type { Defect } from './defect.types'
import { navigate } from '../navigate'

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; defect: Defect }
  | { status: 'not-found' }
  | { status: 'error' }

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function Breadcrumb({ id }: { id: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb">
        <li>Defects</li>
        <li aria-current="page">{id}</li>
      </ol>
    </nav>
  )
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="stack" style={{ gap: 'var(--space-1)' }}>
      <dt style={{ color: 'var(--color-fg-muted)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
        {label}
      </dt>
      <dd style={{ margin: 0, color: value ? 'var(--color-fg)' : 'var(--color-fg-faint)', fontSize: 'var(--font-size-md)' }}>
        {value || 'Not set'}
      </dd>
    </div>
  )
}

function DefectDetailContent({ id, toast }: { id: string; toast?: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    fetchDefect(id).then(
      (defect) => !cancelled && setState({ status: 'loaded', defect }),
      (err) =>
        !cancelled && setState({ status: err instanceof DefectNotFoundError ? 'not-found' : 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  if (state.status === 'loading') {
    return (
      <div className="page" aria-busy="true">
        <div className="page-header">
          <div className="skeleton" style={{ height: 'var(--font-size-3xl)', width: '40%' }} />
        </div>
        <div className="page-body">
          <div className="card skeleton" style={{ height: 'var(--section-gap)' }} />
        </div>
      </div>
    )
  }

  if (state.status === 'not-found') {
    return (
      <div className="page">
        <div className="page-header">
          <Breadcrumb id={id} />
        </div>
        <div className="page-body">
          <div className="empty-state">
            <h2 style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-fg)' }}>Defect not found</h2>
            <p>No defect has the id {id}. Check the link and try again.</p>
          </div>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="page">
        <div className="page-body">
          <div className="alert alert-danger" role="alert">
            <p>We could not load this defect. Check your connection and try again.</p>
            <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const { defect } = state
  const editPath = `/defects/${encodeURIComponent(defect.id)}/edit`
  return (
    <div className="page">
      <div className="page-header">
        <Breadcrumb id={defect.id} />
        <h1 className="page-title">
          <svg className="icon" aria-hidden="true">
            <use href={`${iconsUrl}#i-tag`} />
          </svg>{' '}
          {defect.title}{' '}
          <span style={{ fontFamily: 'var(--font-family-mono)', fontSize: 'var(--font-size-md)', color: 'var(--color-fg-muted)' }}>
            {defect.id}
          </span>
        </h1>
        <div className="page-actions">
          <a
            className="btn btn-secondary"
            href={editPath}
            role="button"
            onClick={(e) => {
              e.preventDefault()
              navigate(editPath)
            }}
          >
            Edit defect
          </a>
        </div>
      </div>
      <div className="page-body">
        <section className="card" aria-label="Details">
          <dl className="stack" style={{ margin: 0, gap: 'var(--density-gap)' }}>
            <Field label="Status" value={defect.status} />
            <Field label="Title" value={defect.title} />
            <Field label="Description" value={defect.description} />
            <Field label="Severity" value={defect.severity} />
            <Field label="Priority" value={defect.priority} />
            <Field label="Project" value={defect.project} />
            <Field label="Component" value={defect.component} />
          </dl>
        </section>
        <section className="card" aria-labelledby="attachments-heading">
          <h2 id="attachments-heading" style={{ fontSize: 'var(--font-size-xl)' }}>
            Attachments
          </h2>
          {defect.attachments.length === 0 ? (
            <div className="empty-state">
              <p>No attachments</p>
            </div>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {defect.attachments.map((a) => (
                <li key={a.id} className="list-row">
                  <span>{a.fileName}</span>
                  <span style={{ color: 'var(--color-fg-muted)', fontSize: 'var(--font-size-sm)' }}>
                    {a.contentType} · {formatSize(a.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default function DefectDetailPage({ id, toast }: { id: string; toast?: string }) {
  return <DefectDetailContent key={id} id={id} toast={toast} />
}
