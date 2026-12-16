import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import { fakeClient, session } from '../test-utils'

function Probe() {
  const a = useAuth()
  return (
    <div>
      <p data-testid="status">{a.status}</p>
      <p data-testid="kind">{String(a.failureKind)}</p>
      <p data-testid="retried">{String(a.retried)}</p>
      <button onClick={() => a.signInWithPassword('maya', 'bad')}>pw</button>
      <button onClick={a.retry}>retry</button>
    </div>
  )
}

afterEach(() => window.history.replaceState({}, '', '/'))

describe('AuthContext', () => {
  it('restores a stored session on load', async () => {
    const client = fakeClient({ currentSession: vi.fn().mockResolvedValue(session) })
    render(<AuthProvider client={client}><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-in'))
  })

  it('signs in when the Okta callback resolves a session', async () => {
    window.history.replaceState({}, '', '/login/callback?code=x&state=y')
    const client = fakeClient()
    render(<AuthProvider client={client}><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-in'))
    expect(client.completeRedirect).toHaveBeenCalledOnce()
    expect(window.location.pathname).toBe('/')
  })

  it('fails when the Okta callback rejects', async () => {
    window.history.replaceState({}, '', '/login/callback?error=access_denied')
    const client = fakeClient({ completeRedirect: vi.fn().mockRejectedValue(new Error('access_denied')) })
    render(<AuthProvider client={client}><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('failed'))
    expect(screen.getByTestId('kind')).toHaveTextContent('okta')
  })

  it('fails on a rejected password sign-in and retry returns to signed-out with retried', async () => {
    const client = fakeClient({ signInWithPassword: vi.fn().mockRejectedValue(new Error('no')) })
    render(<AuthProvider client={client}><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-out'))
    fireEvent.click(screen.getByText('pw'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('failed'))
    expect(screen.getByTestId('kind')).toHaveTextContent('password')
    fireEvent.click(screen.getByText('retry'))
    expect(screen.getByTestId('status')).toHaveTextContent('signed-out')
    expect(screen.getByTestId('retried')).toHaveTextContent('true')
  })
})
