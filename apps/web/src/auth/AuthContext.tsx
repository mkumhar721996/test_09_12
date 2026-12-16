import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AuthClient, Session } from './authClient'

export type AuthStatus = 'signed-out' | 'signing-in' | 'failed' | 'signed-in'
export type FailureKind = 'okta' | 'password' | null

interface AuthValue {
  status: AuthStatus
  session: Session | null
  failureKind: FailureKind
  /** True once the person chose "Try again" after a failure. */
  retried: boolean
  signInWithOkta(): Promise<void>
  signInWithPassword(username: string, password: string): Promise<void>
  retry(): void
  signOut(): Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

const CALLBACK_PATH = '/login/callback'

export function AuthProvider({ client, children }: { client: AuthClient; children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('signing-in')
  const [session, setSession] = useState<Session | null>(null)
  const [failureKind, setFailureKind] = useState<FailureKind>(null)
  const [retried, setRetried] = useState(false)
  const restored = useRef(false)

  useEffect(() => {
    // The authorization code is single use, so a StrictMode re-run must not handle it twice.
    if (restored.current) return
    restored.current = true
    const onCallback = window.location.pathname === CALLBACK_PATH
    const restore = onCallback ? client.completeRedirect() : client.currentSession()
    restore
      .then((s) => {
        if (onCallback) window.history.replaceState({}, '', '/')
        setSession(s)
        setStatus(s ? 'signed-in' : 'signed-out')
      })
      .catch(() => {
        if (onCallback) window.history.replaceState({}, '', '/')
        setFailureKind('okta')
        setStatus('failed')
      })
  }, [client])

  const signInWithOkta = useCallback(async () => {
    setStatus('signing-in')
    try {
      await client.signInWithOkta()
    } catch {
      setFailureKind('okta')
      setStatus('failed')
    }
  }, [client])

  const signInWithPassword = useCallback(
    async (username: string, password: string) => {
      setStatus('signing-in')
      try {
        const s = await client.signInWithPassword(username, password)
        setSession(s)
        setStatus('signed-in')
      } catch {
        setFailureKind('password')
        setStatus('failed')
      }
    },
    [client],
  )

  const retry = useCallback(() => {
    setRetried(true)
    setStatus('signed-out')
  }, [])

  const signOut = useCallback(async () => {
    await client.signOut()
    setSession(null)
    setRetried(false)
    setFailureKind(null)
    setStatus('signed-out')
  }, [client])

  const value = useMemo(
    () => ({ status, session, failureKind, retried, signInWithOkta, signInWithPassword, retry, signOut }),
    [status, session, failureKind, retried, signInWithOkta, signInWithPassword, retry, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
