import './organization-detail.css'
import type { AccessTokenSource, FundraisingConsultant } from './organization-detail'
import { useOrganizationDetail } from './useOrganizationDetail'

type Props = { organizationId: string; onClose: () => void; getAccessToken?: AccessTokenSource }

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function ContactValue({ value }: { value: string | null }) {
  return value ? <span>{value}</span> : <span className="muted-text">Not provided</span>
}

function ConsultantSection({ consultant }: { consultant: FundraisingConsultant | null }) {
  return (
    <>
      <h3 className="section-heading" id="fc-heading">
        Fundraising Consultant
      </h3>
      {consultant ? (
        <div className="fc-lines" role="group" aria-labelledby="fc-heading">
          <p>
            <span className="fc-label">Name:</span> <span>{consultant.name}</span>
          </p>
          <p>
            <span className="fc-label">Email:</span> <ContactValue value={consultant.email} />
          </p>
          <p>
            <span className="fc-label">Phone:</span> <ContactValue value={consultant.phone} />
          </p>
        </div>
      ) : (
        <p className="muted-text tight">Unassigned</p>
      )}
    </>
  )
}

export function OrganizationDetailPanel({ organizationId, onClose, getAccessToken }: Props) {
  const { status, data, retry } = useOrganizationDetail(organizationId, getAccessToken)

  if (status === 'loading') {
    return (
      <section className="card stack" aria-busy="true" aria-label="Loading organization details">
        <div className="skeleton" style={{ height: 'var(--font-size-xl)' }} />
        <div className="skeleton" style={{ height: 'var(--control-height-md)' }} />
        <div className="skeleton" style={{ height: 'var(--control-height-md)' }} />
        <div className="skeleton" style={{ height: 'var(--control-height-md)' }} />
      </section>
    )
  }

  if (status === 'error' || !data) {
    return (
      <div className="alert alert-danger stack" role="alert">
        <p className="tight">We could not load these organization details. Try again.</p>
        <div>
          <button className="btn btn-secondary" type="button" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <section className="card stack" aria-labelledby="panel-title">
      <h2 id="panel-title" className="panel-heading">
        Organization details
      </h2>
      <dl className="detail-grid">
        <dt>Organization</dt>
        <dd>{data.name}</dd>
        <dt>Address</dt>
        <dd>{data.address}</dd>
        <dt>Admin</dt>
        <dd>{data.admin}</dd>
        <dt>Created by</dt>
        <dd>{`${data.createdBy}, ${dateFormat.format(new Date(data.createdAt))}`}</dd>
      </dl>
      <hr className="divider tight" />
      <div className="stack">
        <ConsultantSection consultant={data.fundraisingConsultant} />
      </div>
      <div>
        <button className="btn btn-primary" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </section>
  )
}
