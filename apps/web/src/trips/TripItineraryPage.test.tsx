import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TripItineraryPage from './TripItineraryPage'
import { sampleTrip } from './test-trip'
import type { Activity, Trip } from './trip.types'

// Plain functions instead of vi.fn: vitest's call tracking leaves rejected promises unhandled.
let impl: (id: string) => Promise<Trip> = () => new Promise(() => {})
let addResult: Activity | undefined
const fetchCalls: string[] = []

vi.mock('./trip-api', () => ({
  fetchTrip: (id: string) => {
    fetchCalls.push(id)
    return impl(id)
  },
  addActivity: () =>
    addResult
      ? Promise.resolve(addResult)
      : new Promise(() => {}),
}))

beforeEach(() => {
  fetchCalls.length = 0
  addResult = undefined
  impl = async () => sampleTrip()
})

describe('TripItineraryPage', () => {
  it('shows one column per day with label and date (AC 1)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    const day3 = await screen.findByRole('region', { name: 'Day 3' })
    expect(within(day3).getByText('Thu 14 May')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).filter((h) => /^Day \d$/.test(h.textContent ?? ''))).toHaveLength(4)
  })

  it('shows the cost with a euro sign only when above zero (AC 2, 3)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    const paid = (await screen.findByText('Belém Tower and pastéis de Belém')).closest('article')!
    expect(within(paid).getByText('€22')).toBeInTheDocument()
    const free = screen.getByText('Walk through Alfama to the Miradouro').closest('article')!
    expect(free.textContent).not.toMatch(/€/)
  })

  it('shows kind, title and time on a card (AC 4)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    const card = (await screen.findByText('Dinner at Time Out Market')).closest('article')!
    expect(within(card).getByText('Food')).toBeInTheDocument()
    expect(within(card).getByText('20:00')).toBeInTheDocument()
  })

  it('filters to Sights and updates the count (AC 5, 6)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    expect(await screen.findByRole('status')).toHaveTextContent('9 activities')
    fireEvent.click(screen.getByRole('button', { name: 'Sights' }))
    expect(screen.queryByText('Dinner at Time Out Market')).not.toBeInTheDocument()
    expect(screen.getByText('Belém Tower and pastéis de Belém')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 activities')
    expect(screen.getByRole('button', { name: 'Sights' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the amount spent against the budget (AC 7)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    expect(await screen.findByText('Spent of €1,850')).toBeInTheDocument()
    expect(screen.getByText('€1,240')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute('aria-valuenow', '67')
  })

  it('shows the empty state for a trip with no activities (AC 13)', async () => {
    impl = async () => ({ ...sampleTrip(), days: sampleTrip().days.map((d) => ({ ...d, activities: [] })) })
    render(<TripItineraryPage id="TRIP-1" />)
    expect(await screen.findByText('No activities planned yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add an activity' })).toBeInTheDocument()
  })

  it('returns focus to the header Add activity button after adding from the empty state', async () => {
    impl = async () => ({ ...sampleTrip(), days: sampleTrip().days.map((d) => ({ ...d, activities: [] })) })
    addResult = { id: 'A-1', title: 'Fado night', time: '21:00', kind: 'Food', cost: 0, done: false }
    render(<TripItineraryPage id="TRIP-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Add an activity' }))
    fireEvent.change(screen.getByLabelText('Activity name'), { target: { value: 'Fado night' } })
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add activity' }))
    await screen.findByText('Fado night')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add activity' })).toHaveFocus())
  })

  it('does not show the raw activity id on a card', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    const card = (await screen.findByText('Dinner at Time Out Market')).closest('article')!
    expect(card.querySelector('.id-mono')).toBeNull()
  })

  it('shows loading placeholders while waiting (AC 14)', () => {
    impl = () => new Promise(() => {})
    const { container } = render(<TripItineraryPage id="TRIP-1" />)
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.queryByRole('region', { name: 'Day 1' })).not.toBeInTheDocument()
  })

  it('shows an error and goes back to loading on Try again (AC 15, 16)', async () => {
    impl = () => Promise.reject(new Error('boom'))
    const { container } = render(<TripItineraryPage id="TRIP-1" />)
    expect(await screen.findByText('We could not load this trip')).toBeInTheDocument()
    impl = () => new Promise(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    expect(screen.queryByText('We could not load this trip')).not.toBeInTheDocument()
  })

  it('renders the activities of the saved trip, not sample data (AC 17)', async () => {
    const trip = sampleTrip()
    impl = async () => ({
      ...trip,
      days: [{ label: 'Day 1', date: 'Mon 1 Jun', activities: [{ id: 'X', title: 'My saved activity', time: '09:00', kind: 'Sight', cost: 0, done: false }] }],
    })
    render(<TripItineraryPage id="TRIP-1" />)
    expect(await screen.findByText('My saved activity')).toBeInTheDocument()
    expect(screen.queryByText('Belém Tower and pastéis de Belém')).not.toBeInTheDocument()
  })

  it('shows a notice on Share trip and makes no request (AC 18)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Share trip' }))
    expect(await screen.findByText('Link to Lisbon and Porto copied')).toBeInTheDocument()
    expect(fetchCalls).toEqual(['TRIP-1'])
  })
})
