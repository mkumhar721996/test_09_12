import type { OrganizationSummary } from '../api/organizations'

/** Container only; the organization's fields are STORY-048's. */
export default function OrganizationDetailPanel({
  organization,
  onClose,
}: {
  organization: OrganizationSummary
  onClose: () => void
}) {
  return (
    <section className="card stack" aria-labelledby="panel-title">
      <h2 id="panel-title" className="reset-margin" style={{ fontSize: 'var(--font-size-xl)' }}>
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
