import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { signIn } from './signInApi'

vi.mock('./signInApi', () => ({ signIn: vi.fn() }))
const mockSignIn = vi.mocked(signIn)

async function submit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

const accounts = () => screen.queryByRole('heading', { name: 'Accounts' })

describe('Sign in', () => {
  beforeEach(() => {
    mockSignIn.mockReset()
    window.history.pushState({}, '', '/')
  })

  it('masks the password and asks for no code (AC6, AC8)', () => {
    render(<App />)
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.queryByLabelText(/code/i)).not.toBeInTheDocument()
  })

  it('shows an inline email error and makes no request (AC2)', async () => {
    render(<App />)
    await submit('amara@example', 'pw')
    expect(screen.getByText('Enter an email address like name@example.com.')).toBeVisible()
    expect(mockSignIn).not.toHaveBeenCalled()
  })

  it('shows Accounts when signed in, sending only email and password (AC1, AC6)', async () => {
    mockSignIn.mockResolvedValue('signed_in')
    render(<App />)
    await submit('amara@example.com', 'pw')
    expect(await screen.findByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
    expect(mockSignIn).toHaveBeenCalledWith({ email: 'amara@example.com', password: 'pw' })
  })

  it('shows an inline error, keeps the email and clears the masked password (AC3, AC9)', async () => {
    mockSignIn.mockResolvedValue('invalid_credentials')
    render(<App />)
    await submit('amara@example.com', 'wrong')
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is not correct')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Email')).toHaveValue('amara@example.com')
  })

  it('lets the customer retry after an error (AC4)', async () => {
    mockSignIn.mockResolvedValueOnce('invalid_credentials').mockResolvedValueOnce('signed_in')
    render(<App />)
    await submit('amara@example.com', 'wrong')
    await screen.findByRole('alert')
    await submit('amara@example.com', 'right')
    expect(await screen.findByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
  })

  it('does not show Accounts for a customer not approved (AC5)', async () => {
    mockSignIn.mockResolvedValue('not_approved')
    render(<App />)
    await submit('daniel@example.com', 'pw')
    expect(await screen.findByText('We are still verifying your identity')).toBeVisible()
    expect(accounts()).not.toBeInTheDocument()
  })

  it('does not show Accounts when locked and points to Forgot password (AC7, AC10)', async () => {
    mockSignIn.mockResolvedValue('locked')
    render(<App />)
    await submit('priya@example.com', 'pw')
    expect(await screen.findByRole('alert')).toHaveTextContent('Forgot password')
    expect(accounts()).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password')
  })

  it('explains a further step is needed instead of an outage', async () => {
    mockSignIn.mockResolvedValue('action_required')
    render(<App />)
    await submit('amara@example.com', 'pw')
    expect(await screen.findByRole('alert')).toHaveTextContent('Your sign-in needs another step')
    expect(accounts()).not.toBeInTheDocument()
  })

  it('shows an unavailable message when the service fails', async () => {
    mockSignIn.mockResolvedValue('unavailable')
    render(<App />)
    await submit('amara@example.com', 'pw')
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not sign you in just now')
  })
})
