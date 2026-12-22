import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TripsPage from './TripsPage'
import { fetchTrips } from './trips-api'
import type { TripSummary } from './trip.types'
import { user } from '../defects/test-user'

// Plain function instead of vi.fn: vitest's call tracking leaves rejected promises unhandled.
type Fetch = typeof fetchTrips
const queue: Fetch[] = []
vi.mock('./trips-api', async () => {
  const actual = await vi.importActual<typeof import('./trips-api')>('./trips-api')
  return { ...actual, fetchTrips: () => (queue.length > 1 ? queue.shift()! : queue[0])() }
})

const paris: TripSummary = { id: 'trip-1', destination: 'Paris, France', startDate: '2028-07-05', endDate: '2028-07-10', dayCount: 6 }
const tokyo: TripSummary = { id: 'trip-2', destination: 'Tokyo, Japan', startDate: '2028-07-12', endDate: '2028-07-19', dayCount: 8 }
const resolves = (trips: TripSummary[]): Fetch => async () => trips
const rejects = (): Fetch => async () => {
  throw new Error('down')
}

beforeEach(() => {
  queue.length = 0
  window.history.pushState(null, '', '/trips')
})

describe('TripsPage', () => {
  it('lists the trips with dates and day count (AC 10)', async () => {
    queue.push(resolves([paris, tokyo]))
    render(<TripsPage />)
    expect(await screen.findByRole('button', { name: /Paris, France/ })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('5 – 10 July 2028 · 6 days')).toBeInTheDocument()
  })

  it('opens the selected trip (AC 1)', async () => {
    queue.push(resolves([paris, tokyo]))
    render(<TripsPage />)
    await user.click(await screen.findByRole('button', { name: /Paris, France/ }))
    expect(window.location.pathname).toBe('/trips/trip-1')
  })

  it('shows the empty state with New trip (AC 5, 6)', async () => {
    queue.push(resolves([]))
    render(<TripsPage />)
    expect(await screen.findByText('No trips yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New trip' })).toBeInTheDocument()
  })

  it('shows an error banner (AC 7)', async () => {
    queue.push(rejects())
    render(<TripsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Your trips could not be loaded')
  })

  it('reloads the list when the retry succeeds (AC 8)', async () => {
    queue.push(rejects(), resolves([paris]))
    render(<TripsPage />)
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: /Paris, France/ })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })

  it('keeps the banner when the retry fails (AC 9)', async () => {
    queue.push(rejects(), rejects())
    render(<TripsPage />)
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText(/still could not be loaded/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
