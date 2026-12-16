import { useEffect, type ReactNode } from 'react'

interface ModalProps {
  role?: 'dialog' | 'alertdialog'
  titleId: string
  describedBy?: string
  onClose: () => void
  children: ReactNode
}

/** `.backdrop` + `.modal` from the design system; Escape and a backdrop click close it. */
export function Modal({ role = 'dialog', titleId, describedBy, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="modal" role={role} aria-modal="true" aria-labelledby={titleId} aria-describedby={describedBy}>
        {children}
      </div>
    </>
  )
}
