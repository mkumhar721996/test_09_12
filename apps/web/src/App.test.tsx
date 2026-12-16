import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import App from './App'
import { fakeClient } from './test-utils'
import type { Role } from './auth/authClient'

const roles: Role[] = ['wfc_admin', 'fundraising_consultant', 'org_admin', 'org_staff']

afterEach(() => vi.unstubAllGlobals())

describe('App', () => {
  it('shows the Sign in screen when signed out', async () => {
    render(<App client={fakeClient()} />)
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { hidden: true })).toBeNull()
  })

  it.each(roles)('lands %s on the Organizations list inside the shell after password sign-in', async (role) => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchFn)
    const client = fakeClient({
      signInWithPassword: vi.fn().mockResolvedValue({ accessToken: 'tok-' + role, name: 'Maya', role, organizationId: 'A' }),
    })
    render(<App client={client} />)
    await screen.findByRole('button', { name: 'Sign in with Okta' })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'maya' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pw' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeInTheDocument()
    expect(screen.getByLabelText('Main')).toHaveTextContent('Organizations')
    await waitFor(() => expect(fetchFn).toHaveBeenCalled())
    const init = fetchFn.mock.calls[0][1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-' + role)
  })

  it('returns to Sign in after signing out', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })))
    const client = fakeClient({
      currentSession: vi.fn().mockResolvedValue({ accessToken: 't', name: 'Maya', role: 'org_staff', organizationId: 'A' }),
    })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })
})
