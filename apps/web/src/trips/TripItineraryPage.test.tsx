import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { user } from '../defects/test-user'
import TripItineraryPage from './TripItineraryPage'
import { Activity, Trip } from './trip-model'

const act = (id: string, dayIndex: number, time: string, title: string, kind: Activity['kind'], costEur = 0): Activity => ({
  id,
  dayIndex,
  time,
  title,
  kind,
  costEur,
  done: false,
})

const baseTrip = (): Trip => ({
  id: 't1',
  name: 'Lisbon and Porto',
  dates: '12–16 May',
  travellers: ['Amara Okafor', 'Tomás Ribeiro'],
  budget: 1850,
  days: [
    {
      index: 0,
      label: 'Day 1',
      date: 'Tue 12 May',
      activities: [
        act('a1', 0, '10:00', 'Morning walk', 'Sight', 22),
        act('a2', 0, '12:00', 'Check in', 'Stay'),
        act('a3', 0, '16:00', 'Alfama viewpoint', 'Sight', 0),
      ],
    },
    {
      index: 1,
      label: 'Day 2',
      date: 'Wed 13 May',
      activities: [act('a4', 1, '20:00', 'Dinner at Time Out Market', 'Food', 48), act('a5', 1, '08:00', 'Land', 'Flight', 66)],
    },
  ],
})
const costs136 = (trip: Trip): Trip => {
  trip.days[0].activities[0].costEur = 22
  trip.days[0].activities[2].costEur = 0
  trip.days[1].activities[0].costEur = 48
  trip.days[1].activities[1].costEur = 66
  return trip
}

interface Calls {
  posts: unknown[]
  patches: { url: string; body: { done: boolean } }[]
}

/** Stateful fake API: what is added or toggled is returned by later GETs. */
function mockApi(initial: Trip = baseTrip()) {
  const trip = structuredClone(initial)
  const calls: Calls = { posts: [], patches: [] }
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(init.body as string)
      calls.posts.push(body)
      const created = { id: `new${calls.posts.length}`, costEur: 0, done: false, ...body } as Activity
      trip.days[body.dayIndex].activities.push(created)
      return Response.json(created, { status: 201 })
    }
    if (init?.method === 'PATCH') {
      const body = JSON.parse(init.body as string)
      calls.patches.push({ url, body })
      const found = trip.days.flatMap((d) => d.activities).find((a) => url.endsWith(`/${a.id}`))!
      found.done = body.done
      return Response.json(found)
    }
    return Response.json(trip)
  })
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, calls }
}

afterEach(() => vi.unstubAllGlobals())

describe('TripItineraryPage', () => {
  it('shows one column per day with label, date, titles sorted by time (AC 1, 2, 33)', async () => {
    mockApi()
    render(<TripItineraryPage id="t1" />)
    const cols = await screen.findAllByRole('region', { name: /^Day \d$/ })
    expect(cols).toHaveLength(2)
    expect(within(cols[0]).getByRole('heading', { name: 'Day 1' })).toBeInTheDocument()
    expect(within(cols[0]).getByText('Tue 12 May')).toBeInTheDocument()
    const titles = within(cols[0]).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Morning walk', 'Check in', 'Alfama viewpoint'])
    const day2 = within(cols[1]).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(day2).toEqual(['Land', 'Dinner at Time Out Market'])
  })

  it('filters by type and restores with All (AC 3, 4, 24, 25)', async () => {
    mockApi()
    render(<TripItineraryPage id="t1" />)
    await screen.findByText('Dinner at Time Out Market')
    await user.click(screen.getByRole('button', { name: 'Sights' }))
    expect(screen.queryByText('Dinner at Time Out Market')).not.toBeInTheDocument()
    expect(screen.getByText('Morning walk')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Flight' }))
    expect(screen.getByText('Land')).toBeInTheDocument()
    expect(screen.queryByText('Morning walk')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Stay' }))
    expect(screen.getByText('Check in')).toBeInTheDocument()
    expect(screen.queryByText('Land')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getByText('Dinner at Time Out Market')).toBeInTheDocument()
  })

  it('words the count and shows the empty-day text (AC 5, 6, 7)', async () => {
    mockApi()
    render(<TripItineraryPage id="t1" />)
    await screen.findByText('Morning walk')
    expect(screen.getByRole('status', { name: '' }).textContent).toContain('5 activities')
    await user.click(screen.getByRole('button', { name: 'Stay' }))
    expect(screen.getByText('1 activity')).toBeInTheDocument()
    expect(screen.getAllByText('Nothing planned. Add an activity for this day.')).toHaveLength(1)
  })

  it('shows days, activities and the budget summary with a progress bar (AC 26, 27, 28, 37)', async () => {
    mockApi(costs136(baseTrip()))
    render(<TripItineraryPage id="t1" />)
    await screen.findByText('Morning walk')
    expect(screen.getByText('Spent of €1,850')).toBeInTheDocument()
    expect(screen.getByText('€136')).toBeInTheDocument()
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '7')
    expect(bar.getAttribute('style')).toContain('--progress: 7%')
  })

  it('shares the trip with a notice (AC 18)', async () => {
    mockApi()
    render(<TripItineraryPage id="t1" />)
    await screen.findByText('Morning walk')
    await user.click(screen.getByRole('button', { name: 'Share trip' }))
    expect(await screen.findByText('Link to Lisbon and Porto copied')).toBeInTheDocument()
  })

  it('shows skeletons while loading (AC 20)', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const { container } = render(<TripItineraryPage id="t1" />)
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.queryAllByRole('region', { name: /^Day/ })).toHaveLength(0)
  })

  it.each([
    ['a rejected request', () => Promise.reject(new TypeError('offline'))],
    ['a 500 response', () => Promise.resolve(new Response('no', { status: 500 }))],
  ])('shows the alert for %s and loads again on Try again (AC 19, 34)', async (_name, outcome) => {
    const fetchMock = vi.fn(outcome)
    vi.stubGlobal('fetch', fetchMock)
    const { container } = render(<TripItineraryPage id="t1" />)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('We could not load this trip')
    fetchMock.mockImplementation(() => new Promise(() => {}))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('invites the first activity when the trip has none (AC 21, 22)', async () => {
    const trip = baseTrip()
    trip.days.forEach((d) => (d.activities = []))
    mockApi(trip)
    render(<TripItineraryPage id="t1" />)
    expect(await screen.findByRole('heading', { name: 'No activities planned yet' })).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Add an activity' })
    await user.click(button)
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument()
  })

  it('toggles Done on and off through the API (AC 29, 30)', async () => {
    const { calls } = mockApi()
    render(<TripItineraryPage id="t1" />)
    const card = (await screen.findByText('Morning walk')).closest('article') as HTMLElement
    expect(within(card).queryByText('Done', { selector: '.badge' })).not.toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: /Done/ }))
    await waitFor(() => expect(within(card).getByText('Done', { selector: '.badge' })).toBeInTheDocument())
    expect(calls.patches[0].body).toEqual({ done: true })
    await user.click(within(card).getByRole('button', { name: /Done/ }))
    await waitFor(() => expect(within(card).queryByText('Done', { selector: '.badge' })).not.toBeInTheDocument())
    expect(calls.patches[1].body).toEqual({ done: false })
  })

  it('shows an added activity and Done again after reopening (AC 23, 35, 36)', async () => {
    mockApi()
    const first = render(<TripItineraryPage id="t1" />)
    await screen.findByText('Morning walk')
    await user.click(screen.getByRole('button', { name: 'Add activity' }))
    await user.type(screen.getByLabelText('Activity name'), 'Fado dinner')
    fireEvent.submit(screen.getByRole('dialog').querySelector('form') as HTMLFormElement)
    await screen.findByText('Activity added to Day 1')
    const card = screen.getByText('Morning walk').closest('article') as HTMLElement
    await user.click(within(card).getByRole('button', { name: /Done/ }))
    await waitFor(() => expect(within(card).getByText('Done', { selector: '.badge' })).toBeInTheDocument())
    first.unmount()

    render(<TripItineraryPage id="t1" />)
    expect(await screen.findByText('Fado dinner')).toBeInTheDocument()
    const again = screen.getByText('Morning walk').closest('article') as HTMLElement
    expect(within(again).getByText('Done', { selector: '.badge' })).toBeInTheDocument()
  })
})
