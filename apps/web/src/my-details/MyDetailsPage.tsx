import sprite from '../../design/icons.svg?raw'
import './my-details.css'
import { ContactCard } from './ContactCard'
import { EmploymentCard } from './EmploymentCard'
import { ProfileCard } from './ProfileCard'
import { useMyEmployee } from './useMyEmployee'

function SpriteSheet() {
  return <div hidden dangerouslySetInnerHTML={{ __html: sprite }} />
}

export default function MyDetailsPage() {
  const { status, employee, retry, saveContact } = useMyEmployee()

  return (
    <main className="app-content">
      <SpriteSheet />
      <div className="page" data-layout="split">
        <div className="crumb">Settings / My details</div>
        <div className="page-header">
          <div>
            <h1 className="page-title">My details</h1>
            <p className="text-muted">
              Your profile and employment details. Only you can see this page.
            </p>
          </div>
        </div>
        <div className="page-body">
          {status === 'loading' && (
            <section aria-busy="true">
              <div className="me-layout">
                <div className="stack">
                  <div className="skeleton skel-card" />
                  <div className="skeleton skel-card" />
                </div>
                <div className="skeleton skel-card" />
              </div>
            </section>
          )}
          {status === 'error' && (
            <div className="alert alert-danger" role="alert">
              <strong>We couldn't load your details.</strong> Nothing has been changed. Check your
              connection and try again.
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={retry}>
                  Try again
                </button>
              </div>
            </div>
          )}
          {status === 'not-found' && (
            <div className="empty-state">
              <h2 className="text-xl">Record not found</h2>
              <p className="text-muted">
                We couldn't find that employee record. You can only open your own details.
              </p>
              <button className="btn btn-primary" type="button" onClick={retry}>
                Go to my details
              </button>
            </div>
          )}
          {status === 'ready' && employee && (
            <div className="me-layout">
              <div className="stack">
                <ProfileCard employee={employee} />
                <EmploymentCard employee={employee} />
              </div>
              <ContactCard contact={employee.contact} onSave={saveContact} />
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
