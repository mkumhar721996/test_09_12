import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the Sign in screen at the root', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('renders the Accounts placeholder at /accounts', () => {
    window.history.pushState({}, '', '/accounts')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
  })
})
