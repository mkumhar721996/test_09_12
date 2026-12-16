import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ContactDetails } from './types'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
  initial: ContactDetails
  onSave: (contact: ContactDetails) => Promise<void>
  onCancel: () => void
}

export function ContactForm({ initial, onSave, onCancel }: Props) {
  const [values, setValues] = useState<ContactDetails>(initial)
  const [emailInvalid, setEmailInvalid] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const phoneRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => phoneRef.current?.focus(), [])

  const set = (key: keyof ContactDetails) => (value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next = {
      phone: values.phone.trim(),
      personalEmail: values.personalEmail.trim(),
      address: values.address.trim(),
    }
    if (!EMAIL.test(next.personalEmail)) {
      setValues(next)
      setEmailInvalid(true)
      emailRef.current?.focus()
      return
    }
    setEmailInvalid(false)
    setFailed(false)
    setSaving(true)
    try {
      await onSave(next)
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form className="contact-form" noValidate onSubmit={submit}>
      <div className="field">
        <label htmlFor="contact-phone">Phone</label>
        <input
          ref={phoneRef}
          className="input"
          id="contact-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          value={values.phone}
          onChange={(e) => set('phone')(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-email">Personal email</label>
        <input
          ref={emailRef}
          className="input"
          id="contact-email"
          name="personalEmail"
          type="email"
          autoComplete="email"
          aria-describedby="contact-email-err"
          aria-invalid={emailInvalid ? 'true' : undefined}
          value={values.personalEmail}
          onChange={(e) => set('personalEmail')(e.target.value)}
        />
        <div className="field-error" id="contact-email-err" role="alert" hidden={!emailInvalid}>
          {emailInvalid &&
            'Enter an email address like name@example.org. Your other changes are kept.'}
        </div>
      </div>
      <div className="field">
        <label htmlFor="contact-address">Home address</label>
        <textarea
          className="input"
          id="contact-address"
          name="address"
          rows={3}
          autoComplete="street-address"
          value={values.address}
          onChange={(e) => set('address')(e.target.value)}
        />
      </div>
      {failed && (
        <div className="field-error" role="alert">
          We couldn't save your changes. Try again.
        </div>
      )}
      <div className="form-row">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button className="btn btn-secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
