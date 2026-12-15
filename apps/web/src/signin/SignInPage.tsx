import { IconSprite } from '../components/Icon'
import SignInForm from './SignInForm'

export default function SignInPage({ onSignedIn }: { onSignedIn: () => void }) {
  return (
    <div className="signin-page">
      <IconSprite />
      <header className="signin-header">
        <strong>Banking Management</strong>
      </header>
      <main className="signin-main">
        <div className="card auth-card stack">
          <h1 className="signin-title">Sign in</h1>
          <p className="signin-intro">Use your bank account details to continue.</p>
          <SignInForm onSignedIn={onSignedIn} />
          <p className="signin-register">
            New customer? <a href="/register">Open an account</a>
          </p>
        </div>
      </main>
    </div>
  )
}
