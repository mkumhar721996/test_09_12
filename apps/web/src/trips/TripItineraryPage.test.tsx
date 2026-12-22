import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { user } from '../defects/test-user'
import TripItineraryPage from './TripItineraryPage'

const trip = {
  id: 't1',
  name: 'Paris',
  days: [
    { id: '2027-03-01', label: 'Day 1', activities: [{ id: 'A0', tripId: 't1', name: 'Eiffel', day: '2027-03-01', time: '10:00' }] },
    { id: '2027-03-02', label: 'Day 2', activities: [] },
  ],
}

function mockApi() {
  let n = 0
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      return Response.json({ id: `ACT-${++n}`, tripId: 't1', ...JSON.parse(init.body as string) }, { status: 201 })
    }
    return Response.json(trip)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function addActivity(name: string, day: string, time: string) {
  await user.type(screen.getByLabelText('Activity name'), name)
  await user.selectOptions(screen.getByLabelText('Day'), day)
  await user.type(screen.getByLabelText('Time'), time)
  await user.click(screen.getByRole('button', { name: 'Save activity' }))
}

describe('TripItineraryPage > add activity', () => {
  beforeEach(() => {
    mockApi()
    render(<TripItineraryPage tripId="t1" />)
  })

  it('opens the panel from the header button (AC1)', async () => {
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toBeInTheDocument()
    expect(screen.getByLabelText('Day')).toBeInTheDocument()
    expect(screen.getByLabelText('Time')).toBeInTheDocument()
  })

  it('opens the panel from an empty day (AC1)', async () => {
    await screen.findByRole('heading', { name: /itinerary/i })
    await user.click(within(screen.getByRole('region', { name: 'Day 2' })).getByRole('button', { name: 'Add an activity' }))
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument()
  })

  it('lists the saved activity under its day and closes the panel (AC3, AC4)', async () => {
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    await addActivity('Louvre', '2027-03-02', '09:00')
    expect(await within(screen.getByRole('region', { name: 'Day 2' })).findByText('Louvre')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /itinerary/i })).toBeInTheDocument()
  })

  it('lists both activities at the same time on one day (AC10)', async () => {
    for (const name of ['First', 'Second']) {
      await user.click(await screen.findByRole('button', { name: 'Add activity' }))
      await addActivity(name, '2027-03-01', '09:00')
      await within(screen.getByRole('region', { name: 'Day 1' })).findByText(name)
    }
    const day1 = within(screen.getByRole('region', { name: 'Day 1' }))
    expect(day1.getByText('First')).toBeInTheDocument()
    expect(day1.getByText('Second')).toBeInTheDocument()
  })

  it('Cancel closes the panel and adds nothing (AC5, AC6)', async () => {
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    await user.type(screen.getByLabelText('Activity name'), 'Louvre')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /itinerary/i })).toBeInTheDocument()
    expect(screen.queryByText('Louvre')).not.toBeInTheDocument()
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1)
  })
})
