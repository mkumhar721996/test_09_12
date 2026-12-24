import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect } from 'vitest'
import App from './App'

afterEach(() => window.history.pushState({}, '', '/'))

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('renders the trip page at /trips/:id', () => {
    window.history.pushState({}, '', '/trips/TRIP-1')
    const { container } = render(<App />)
    expect(screen.queryByRole('heading', { name: 'Web App' })).not.toBeInTheDocument()
    expect(container.querySelector('.page')).not.toBeNull()
  })
})
