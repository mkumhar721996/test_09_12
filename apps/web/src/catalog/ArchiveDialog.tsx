import { Modal } from './Modal'

interface ArchiveDialogProps {
  title: string
  text: string
  keepLabel: string
  confirmLabel: string
  pending: boolean
  onConfirm: () => void
  onClose: () => void
}

/** Confirmation before archiving a project or component. */
export function ArchiveDialog({ title, text, keepLabel, confirmLabel, pending, onConfirm, onClose }: ArchiveDialogProps) {
  return (
    <Modal role="alertdialog" titleId="arch-title" describedBy="arch-text" onClose={onClose}>
      <div className="stack">
        <h2 className="text-xl" id="arch-title">
          {title}
        </h2>
        <p id="arch-text">{text}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} autoFocus>
            {keepLabel}
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={pending}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
