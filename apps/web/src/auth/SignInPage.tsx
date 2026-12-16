import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from './AuthContext'

export default function SignInPage() {
  const { status, retried, signInWithOkta, signInWithPassword, retry } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({})
  const usernameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const pending = status === 'signing-in'

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const next = {
      username: username.trim() ? undefined : 'Enter your username.',
      password: password ? undefined : 'Enter your password.',
    }
    setErrors(next)
    if (next.username) return usernameRef.current?.focus()
    if (next.password) return passwordRef.current?.focus()
    void signInWithPassword(username.trim(), password)
  }

  return (
    <main className="signin-wrap">
      <div className="signin-card stack">
        <div className="stack-sm" style={{ textAlign: 'center' }}>
          <h1 className="page-title">Sign in</h1>
          <p className="muted-text">Sign in with your organization account to continue.</p>
        </div>

        {status === 'failed' ? (
          <div className="card stack">
            <div className="alert alert-danger" role="alert">
              <div className="stack-sm">
                <strong>Sign-in failed</strong>
                <span>Sign-in failed. Try again or contact your WFC Admin.</span>
              </div>
            </div>
            <button className="btn btn-primary btn-block" type="button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <div className="card stack">
            {retried && (
              <div className="alert alert-danger" role="alert">
                <div className="stack-sm">
                  <strong>Sign-in failed</strong>
                  <span>
                    We couldn't sign you in with those details. Check your username and password, or sign in with Okta.
                  </span>
                </div>
              </div>
            )}
            <button
              className="btn btn-primary btn-lg btn-block"
              type="button"
              disabled={pending}
              onClick={() => void signInWithOkta()}
            >
              Sign in with Okta
            </button>
            <div className="divider-label" role="separator">
              or use your username
            </div>
            <form className="stack" noValidate onSubmit={onSubmit}>
              <div className="field">
                <label htmlFor="username">Username</label>
                <input
                  ref={usernameRef}
                  className={errors.username ? 'input is-invalid' : 'input'}
                  id="username"
                  name="username"
                  placeholder="Username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  aria-invalid={errors.username ? true : undefined}
                  aria-describedby={errors.username ? 'username-error' : undefined}
                />
                {errors.username && (
                  <span className="field-error" id="username-error">
                    {errors.username}
                  </span>
                )}
              </div>
              <div className="field">
                <label htmlFor="password">Password</label>
                <input
                  ref={passwordRef}
                  className={errors.password ? 'input is-invalid' : 'input'}
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                {errors.password && (
                  <span className="field-error" id="password-error">
                    {errors.password}
                  </span>
                )}
              </div>
              <button className="btn btn-secondary btn-block" type="submit" disabled={pending}>
                {pending ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  )
}
