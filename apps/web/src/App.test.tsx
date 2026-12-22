import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'
import { user } from './defects/test-user'

vi.mock('./trips/trips-api', async () => {
  const actual = await vi.importActual<typeof import('./trips/trips-api')>('./trips/trips-api')
  return {
    ...actual,
    fetchTrips: async () => [
      { id: 'trip-1', destination: 'Paris, France', startDate: '2028-07-05', endDate: '2028-07-10', dayCount: 6 },
    ],
    fetchTrip: async () => ({
      id: 'trip-1',
      destination: 'Paris, France',
      startDate: '2028-07-05',
      endDate: '2028-07-05',
      dayCount: 1,
      days: [{ dayNumber: 1, date: '2028-07-05', activities: [] }],
    }),
  }
})

describe('App > trips routes', () => {
  it('opens a trip from the list and returns with All trips (AC 1, 4)', async () => {
    window.history.pushState(null, '', '/trips')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Trips' })).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /Paris, France/ }))
    await user.click(await screen.findByRole('button', { name: 'All trips' }))
    expect(await screen.findByRole('heading', { name: 'Trips' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/trips')
    window.history.pushState(null, '', '/')
  })
})

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })
})
