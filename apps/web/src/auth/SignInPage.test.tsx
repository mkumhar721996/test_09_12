import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { AuthProvider } from './AuthContext'
import SignInPage from './SignInPage'
import { fakeClient } from '../test-utils'
import type { AuthClient } from './authClient'

async function setup(over: Partial<AuthClient> = {}) {
  const client = fakeClient(over)
  render(
    <AuthProvider client={client}>
      <SignInPage />
    </AuthProvider>,
  )
  await screen.findByRole('button', { name: 'Sign in with Okta' })
  return client
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

describe('SignInPage', () => {
  it('AC1: Sign in with Okta starts the Okta redirect', async () => {
    const client = await setup()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in with Okta' }))
    expect(client.signInWithOkta).toHaveBeenCalledOnce()
  })

  it('AC2: submits the typed credentials', async () => {
    const client = await setup()
    type('Username', 'maya')
    type('Password', 'pw')
    submit()
    await waitFor(() => expect(client.signInWithPassword).toHaveBeenCalledWith('maya', 'pw'))
  })

  it('AC2: empty fields show inline errors and do not call the client', async () => {
    const client = await setup()
    submit()
    expect(screen.getByText('Enter your username.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Username')).toHaveFocus()
    expect(client.signInWithPassword).not.toHaveBeenCalled()
  })

  it('AC3: a failed attempt shows the error card, and Try again shows the form with the alert above it', async () => {
    await setup({ signInWithPassword: vi.fn().mockRejectedValue(new Error('no')) })
    type('Username', 'maya')
    type('Password', 'bad')
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in failed. Try again or contact your WFC Admin.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    const alert = screen.getByRole('alert')
    const form = screen.getByRole('button', { name: 'Sign in' }).closest('form')!
    expect(alert).toHaveTextContent("We couldn't sign you in with those details.")
    expect(alert.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByLabelText('Username')).toHaveValue('maya')
  })

  it('AC3: a failed Okta callback shows the same error card', async () => {
    window.history.replaceState({}, '', '/login/callback?error=access_denied')
    render(
      <AuthProvider client={fakeClient({ completeRedirect: vi.fn().mockRejectedValue(new Error('denied')) })}>
        <SignInPage />
      </AuthProvider>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in failed. Try again or contact your WFC Admin.')
    window.history.replaceState({}, '', '/')
  })
})
