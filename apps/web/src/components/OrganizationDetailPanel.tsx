import { useEffect, useRef } from 'react'
import type { OrganizationSummary } from '../api/organizations'

/** Container only; the organization's fields are STORY-048's. */
export default function OrganizationDetailPanel({
  organization,
  onClose,
}: {
  organization: OrganizationSummary
  onClose: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)

  // Opening the panel moves focus to its heading so the change is announced and reachable.
  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className="card stack" aria-labelledby="panel-title">
      <h2 id="panel-title" ref={heading} tabIndex={-1} className="reset-margin" style={{ fontSize: 'var(--font-size-xl)' }}>
        Organization details
      </h2>
      <p className="reset-margin">{organization.name}</p>
      <div>
        <button className="btn btn-primary" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </section>
  )
}
