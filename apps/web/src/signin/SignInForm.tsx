import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { signIn } from './signInApi'
import { isValidEmail } from './validateEmail'

type Status = 'default' | 'invalid-email' | 'error' | 'not-approved' | 'locked' | 'action-required' | 'signing-in' | 'unavailable' | 'signed-in'

const SIGNED_IN_DELAY_MS = 500
const EMAIL_ERROR = 'Enter an email address like name@example.com.'

function Alert({ kind, icon, role = 'alert', id, title, children }: {
  kind: 'danger' | 'warning' | 'info' | 'success'
  icon: 'flag' | 'clock' | 'check'
  role?: 'alert' | 'status'
  id?: string
  title?: string
  children: ReactNode
}) {
  return (
    <div className={`alert alert-${kind}`} role={role} id={id}>
      <Icon name={icon} />
      <div>
        {title && <p className="alert-title">{title}</p>}
        <p>{children}</p>
      </div>
    </div>
  )
}

export default function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<Status>('default')

  useEffect(() => {
    if (status !== 'signed-in') return
    const timer = setTimeout(onSignedIn, SIGNED_IN_DELAY_MS)
    return () => clearTimeout(timer)
  }, [status, onSignedIn])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isValidEmail(email)) {
      setStatus('invalid-email')
      return
    }
    setStatus('signing-in')
    const outcome = await signIn({ email: email.trim(), password })
    if (outcome === 'signed_in') {
      setStatus('signed-in')
      return
    }
    setPassword('')
    setStatus(
      {
        invalid_email: 'invalid-email',
        invalid_credentials: 'error',
        not_approved: 'not-approved',
        locked: 'locked',
        action_required: 'action-required',
        unavailable: 'unavailable',
      }[outcome] as Status,
    )
  }

  const busy = status === 'signing-in' || status === 'signed-in'
  const emailInvalid = status === 'invalid-email'
  const credentialsInvalid = status === 'error'
  const errorId = credentialsInvalid ? 'sign-in-error' : undefined
  const cleared = status !== 'default' && status !== 'invalid-email' && status !== 'signing-in' && status !== 'signed-in'

  return (
    <div className="stack" aria-busy={status === 'signing-in'}>
      {credentialsInvalid && (
        <Alert kind="danger" icon="flag" id="sign-in-error">
          Email or password is not correct. Check your details and try again.
        </Alert>
      )}
      {status === 'not-approved' && (
        <Alert kind="info" icon="clock" title="We are still verifying your identity">
          You can sign in once your account is approved. We will message you with the outcome.
        </Alert>
      )}
      {status === 'locked' && (
        <Alert kind="warning" icon="flag" title="Your account is temporarily locked">
          You cannot sign in right now, even with the correct details. Use the Forgot password link below to reset your
          password, or try again later.
        </Alert>
      )}
      {status === 'action-required' && (
        <Alert kind="warning" icon="flag" title="Your sign-in needs another step">
          Your details are correct, but we cannot finish signing you in here yet. Use the Forgot password link below to
          reset your password, or contact support.
        </Alert>
      )}
      {status === 'unavailable' && (
        <Alert kind="danger" icon="flag">
          We could not sign you in just now. Try again in a moment.
        </Alert>
      )}
      {status === 'signed-in' && (
        <Alert kind="success" icon="check" role="status" title="Signed in">
          Opening your Accounts.
        </Alert>
      )}
      {status !== 'signed-in' && (
        <>
          <form className="stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                className={`input${emailInvalid || credentialsInvalid ? ' is-invalid' : ''}`}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                aria-invalid={emailInvalid || credentialsInvalid || undefined}
                aria-describedby={emailInvalid ? 'email-error' : errorId}
              />
              {emailInvalid && (
                <span className="field-error" id="email-error" role="alert">
                  {EMAIL_ERROR}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                className={`input${credentialsInvalid ? ' is-invalid' : ''}`}
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                aria-invalid={credentialsInvalid || undefined}
                aria-describedby={errorId ?? 'password-hint'}
              />
              <span className="field-hint" id="password-hint">
                {cleared
                  ? 'For your security we cleared the password. Enter it again.'
                  : 'Email and password only. We never ask for a one-time code.'}
              </span>
            </div>
            <button className="btn btn-primary btn-lg w-full" type="submit" disabled={busy}>
              {status === 'signing-in' ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <a className={`btn ${status === 'locked' ? 'btn-secondary' : 'btn-ghost'} w-full`} href="/forgot-password">
            Forgot password?
          </a>
        </>
      )}
    </div>
  )
}
