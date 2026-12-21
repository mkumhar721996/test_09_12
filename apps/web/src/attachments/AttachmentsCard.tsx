import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  listAttachments,
  removeAttachment,
  uploadAttachments,
  type Attachment,
  type AttachmentList,
  type RejectedFile,
} from './attachmentsApi'
import './attachments.css'

const MB = 1_048_576
const ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.log,.txt,.pdf,.doc,.docx,.odt,.rtf,.xls,.xlsx,.csv'
const TOAST_MS = 4000

type LoadState = 'loading' | 'ready' | 'failed'

interface Feedback {
  attached: string[]
  rejected: RejectedFile[]
  error?: string
}

const mb = (bytes: number) => `${Math.round((bytes / MB) * 10) / 10} MB`
const extensionOf = (name: string) => name.slice(name.lastIndexOf('.') + 1).toUpperCase()
const thumbLabel = (item: Attachment) =>
  item.contentType ? (item.contentType.startsWith('image/') ? 'IMG' : 'DOC') : extensionOf(item.fileName)
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const countLabel = (n: number, singular: string, plural: string) => (n === 1 ? singular : `${n} ${plural}`)

function Icon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  )
}

export function AttachmentsCard({ defectId, canEdit }: { defectId: string; canEdit: boolean }) {
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<AttachmentList | null>(null)
  const [uploading, setUploading] = useState<File[]>([])
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [pendingRemove, setPendingRemove] = useState<Attachment | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setState('loading')
    try {
      setData(await listAttachments(defectId))
      setState('ready')
    } catch {
      setState('failed')
    }
  }, [defectId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const attach = async (files: File[]) => {
    if (!files.length) return
    setUploading(files)
    setFeedback(null)
    try {
      const result = await uploadAttachments(defectId, files)
      setFeedback({ attached: result.attached.map((a) => a.fileName), rejected: result.rejected })
      setData(await listAttachments(defectId))
    } catch {
      setFeedback({ attached: [], rejected: [], error: 'We could not attach the files. Try again in a moment.' })
    } finally {
      setUploading([])
    }
  }

  const confirmRemove = async () => {
    const target = pendingRemove
    if (!target) return
    setPendingRemove(null)
    try {
      await removeAttachment(defectId, target.id)
      setData(await listAttachments(defectId))
      setFeedback(null)
      setToast(`${target.fileName} removed`)
    } catch {
      setFeedback({ attached: [], rejected: [], error: `We could not remove ${target.fileName}. Try again in a moment.` })
    }
  }

  const items = data?.items ?? []
  const used = data?.usedBytes ?? 0
  const limit = data?.limitBytes ?? 50 * MB
  const busy = uploading.length > 0
  const usageStyle = { '--progress': `${Math.min(100, (used / limit) * 100)}%` } as CSSProperties
  const addButton = (
    <button type="button" className="btn btn-primary" disabled={!canEdit || busy} onClick={() => input.current?.click()} aria-describedby={canEdit ? undefined : 'att-ro-why'}>
      <Icon name="plus" />
      <span>{busy ? 'Attaching…' : 'Add files'}</span>
    </button>
  )

  return (
    <section className="card stack" aria-labelledby="att-h">
      <div className="card-header">
        <h2 className="text-xl" id="att-h">
          Attachments {state === 'ready' && <span className="text-muted">({items.length})</span>}
        </h2>
      </div>
      <p className="att-limits text-muted text-sm">
        Images and documents, up to 10 MB each. Up to 50 MB per defect.
      </p>

      {state === 'loading' && (
        <div aria-busy="true" className="att-skel">
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
        </div>
      )}

      {state === 'failed' && (
        <div className="alert alert-danger" role="alert">
          <Icon name="flag" />
          <div>
            <strong>We could not load the attachments</strong>
            <p>Your files are stored. Try again in a moment.</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}

      {state === 'ready' && (
        <div className="stack">
          {!canEdit && (
            <div className="alert alert-info" role="status">
              <Icon name="user" />
              <div>
                <strong>You can view these files but not change them</strong>
                <p>Adding and removing attachments is open to Reporters, Developers, QA/Tester and Manager/Admin.</p>
              </div>
            </div>
          )}

          {(items.length > 0 || busy || !canEdit) && (
            <div className="cluster">
              {addButton}
              {!canEdit && (
                <span className="text-sm text-muted" id="att-ro-why">
                  Not available for your role.
                </span>
              )}
            </div>
          )}

          <div className="att-usage">
            <div
              className="progress"
              role="progressbar"
              aria-label="Space used on this defect"
              aria-valuemin={0}
              aria-valuemax={50}
              aria-valuenow={Math.round((used / MB) * 10) / 10}
              style={usageStyle}
            >
              <span />
            </div>
            <div className="text-sm text-muted" aria-live="polite">
              {mb(used)} of {mb(limit)} used on this defect, {mb(Math.max(0, limit - used))} left
            </div>
          </div>

          <div className="att-feedback" aria-live="polite">
            {feedback?.attached.length ? (
              <div className="alert alert-success" role="status">
                <Icon name="check" />
                <div>
                  <strong>{countLabel(feedback.attached.length, '1 file attached', 'files attached')}</strong>
                  <ul>
                    {feedback.attached.map((name, i) => (
                      <li key={`${name}-${i}`}>{name}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
            {feedback?.rejected.length ? (
              <div className="alert alert-danger" role="alert">
                <Icon name="flag" />
                <div>
                  <strong>{countLabel(feedback.rejected.length, '1 file was not attached', 'files were not attached')}</strong>
                  <ul>
                    {feedback.rejected.map((r, i) => (
                      <li key={`${r.fileName}-${i}`}>
                        <strong>{r.fileName}</strong> ({mb(r.sizeBytes)}): {r.message}
                      </li>
                    ))}
                  </ul>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFeedback({ ...feedback, rejected: [] })}>
                  Dismiss
                </button>
              </div>
            ) : null}
            {feedback?.error ? (
              <div className="alert alert-danger" role="alert">
                <Icon name="flag" />
                <div>{feedback.error}</div>
              </div>
            ) : null}
          </div>

          {busy && (
            <div className="att-up" aria-busy="true">
              {uploading.map((file, i) => (
                <div className="cluster cluster-between" key={`${file.name}-${i}`}>
                  <span className="att-name">{file.name}</span>
                  <span className="att-size">{mb(file.size)}</span>
                </div>
              ))}
              <div className="progress" role="progressbar" aria-label="Attaching files" style={{ '--progress': '100%' } as CSSProperties}>
                <span />
              </div>
              <div className="text-sm text-muted">{countLabel(uploading.length, 'Attaching 1 file…', 'Attaching files…')}</div>
            </div>
          )}

          {items.length > 0 ? (
            <div className="att-list" role="list" aria-label="Attached files">
              {items.map((item) => (
                <div className="list-row att-row" role="listitem" key={item.id}>
                  <span className="att-thumb" aria-hidden="true">
                    {thumbLabel(item)}
                  </span>
                  <div className="att-main">
                    <div className="att-name">{item.fileName}</div>
                    <div className="att-meta">
                      Added by {item.uploadedBy} on {formatDate(item.createdAt)}
                    </div>
                  </div>
                  <span className="att-size">{mb(item.sizeBytes)}</span>
                  {canEdit && (
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${item.fileName}`} onClick={() => setPendingRemove(item)}>
                      <Icon name="trash" />
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            !busy && (
              <div className="empty-state">
                <h3 className="text-xl">No attachments</h3>
                <p>Add screenshots, logs or other files that help someone reproduce this defect.</p>
                {canEdit ? addButton : null}
              </div>
            )
          )}
        </div>
      )}

      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={ACCEPT}
        tabIndex={-1}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          void attach(files)
        }}
      />

      {pendingRemove && (
        <>
          <div className="backdrop" onClick={() => setPendingRemove(null)} />
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="att-remove-h">
            <h2 className="text-xl" id="att-remove-h">
              Remove attachment?
            </h2>
            <p>
              “<span className="att-name">{pendingRemove.fileName}</span>” will no longer be listed on this defect. Anyone who needs it will have
              to attach it again.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-danger" onClick={() => void confirmRemove()}>
                Remove attachment
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setPendingRemove(null)}>
                Keep attachment
              </button>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </section>
  )
}
