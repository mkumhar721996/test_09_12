import { useEffect, useState } from 'react'
import { ContactForm } from './ContactForm'
import type { ContactDetails, EmployeeSelfView } from './types'

interface Props {
  contact: EmployeeSelfView['contact']
  onSave: (contact: ContactDetails) => Promise<void>
}

export function ContactCard({ contact, onSave }: Props) {
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(false), 4000)
    return () => clearTimeout(timer)
  }, [saved])

  async function save(next: ContactDetails) {
    await onSave(next)
    setEditing(false)
    setSaved(true)
  }

  return (
    <div className="card stack" aria-labelledby="con-h">
      <div className="card-title">
        <h2 className="text-xl" id="con-h">
          Contact details
        </h2>
        {!editing && (
          <button className="btn btn-secondary" type="button" onClick={() => setEditing(true)}>
            <svg className="icon" aria-hidden="true">
              <use href="#i-user" />
            </svg>
            Edit contact details
          </button>
        )}
      </div>
      {editing ? (
        <ContactForm initial={contact} onSave={save} onCancel={() => setEditing(false)} />
      ) : (
        <>
          <dl className="facts">
            <dt>Work email</dt>
            <dd>{contact.workEmail}</dd>
            <dt>Phone</dt>
            <dd>{contact.phone}</dd>
            <dt>Personal email</dt>
            <dd>{contact.personalEmail}</dd>
            <dt>Home address</dt>
            <dd>{contact.address}</dd>
          </dl>
          <p className="text-muted">Work email is set by HR. You can change the rest.</p>
        </>
      )}
      {saved && (
        <div className="toast" role="status">
          Contact details saved
        </div>
      )}
    </div>
  )
}
