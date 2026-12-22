import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TripItineraryPage from './TripItineraryPage'
import { fetchTrip, TripNotFoundError } from './trips-api'
import type { TripDetail } from './trip.types'
import { user } from '../defects/test-user'

type Fetch = typeof fetchTrip
let impl: Fetch = () => new Promise(() => {})
vi.mock('./trips-api', async () => {
  const actual = await vi.importActual<typeof import('./trips-api')>('./trips-api')
  return { ...actual, fetchTrip: (id: string) => impl(id) }
})

const days = [1, 2, 3, 4, 5, 6].map((n) => ({
  dayNumber: n,
  date: `2028-07-${String(4 + n).padStart(2, '0')}`,
  activities: n === 1 ? [{ id: 'a1', date: '2028-07-05', time: '13:00', name: 'Lunch at Le Marais' }] : [],
}))
const paris: TripDetail = {
  id: 'trip-1',
  destination: 'Paris, France',
  startDate: '2028-07-05',
  endDate: '2028-07-10',
  dayCount: 6,
  days,
}

beforeEach(() => {
  impl = async () => paris
  window.history.pushState(null, '', '/trips/trip-1')
})

describe('TripItineraryPage', () => {
  it('shows the destination (AC 2)', async () => {
    render(<TripItineraryPage id="trip-1" />)
    expect(await screen.findByRole('heading', { name: 'Paris, France' })).toBeInTheDocument()
    expect(screen.getByText('5 – 10 July 2028 · 6 days')).toBeInTheDocument()
  })

  it('shows one card per day with its activities (AC 3)', async () => {
    render(<TripItineraryPage id="trip-1" />)
    const list = await screen.findByRole('list', { name: 'Itinerary by day' })
    const cards = within(list).getAllByRole('heading', { level: 3 })
    expect(cards.map((h) => h.textContent)).toEqual([
      'Day 1Wed 5 July',
      'Day 2Thu 6 July',
      'Day 3Fri 7 July',
      'Day 4Sat 8 July',
      'Day 5Sun 9 July',
      'Day 6Mon 10 July',
    ])
    expect(within(list).getByText('Lunch at Le Marais')).toBeInTheDocument()
    expect(within(list).getAllByText('No activities planned yet.')).toHaveLength(5)
  })

  it('returns to the trip list (AC 4)', async () => {
    render(<TripItineraryPage id="trip-1" />)
    await user.click(await screen.findByRole('button', { name: 'All trips' }))
    expect(window.location.pathname).toBe('/trips')
  })

  it('shows not found for an unknown trip', async () => {
    impl = async () => {
      throw new TripNotFoundError()
    }
    render(<TripItineraryPage id="NOPE" />)
    expect(await screen.findByText('Trip not found')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All trips' })).toBeInTheDocument()
  })

  it('shows an error with Try again', async () => {
    impl = async () => {
      throw new Error('down')
    }
    render(<TripItineraryPage id="trip-1" />)
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded')
    impl = async () => paris
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Paris, France' })).toBeInTheDocument()
  })
})
