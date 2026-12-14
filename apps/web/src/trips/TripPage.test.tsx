import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TripPage from './TripPage'
import type { Trip } from './types'

// Minimal user-event stand-in on fireEvent (user-event is not a dependency of this app).
const user = {
  click: async (el: HTMLElement) => {
    fireEvent.click(el)
  },
  type: async (el: HTMLElement, text: string) => {
    fireEvent.change(el, { target: { value: text } })
  },
  selectOptions: async (el: HTMLElement, label: string) => {
    const option = within(el).getByRole('option', { name: label })
    fireEvent.change(el, { target: { value: option.getAttribute('value') ?? label } })
  },
}

const a = (id: number, name: string, time: string, kind: string, cost = 0, done = false) => ({
  id: `TRIP-${id}`,
  name,
  time,
  kind,
  cost,
  done,
})

const trip = {
  id: 'lisbon-porto',
  name: 'Lisbon and Porto',
  dates: '12–16 May',
  travellers: ['Amara Okafor', 'Tomás Ribeiro'],
  budget: 1850,
  spent: 1240,
  days: [
    {
      label: 'Day 1',
      date: 'Tue 12 May',
      activities: [
        a(101, 'Land at Humberto Delgado airport', '09:40', 'Flight', 0, true),
        a(102, 'Check in at Casa do Alfama', '12:00', 'Stay', 0, true),
        a(103, 'Walk through Alfama to the Miradouro', '16:00', 'Sight'),
      ],
    },
    {
      label: 'Day 2',
      date: 'Wed 13 May',
      activities: [
        a(104, 'Belém Tower and pastéis de Belém', '10:00', 'Sight', 22),
        a(105, 'Dinner at Time Out Market', '20:00', 'Food', 48),
      ],
    },
    {
      label: 'Day 3',
      date: 'Thu 14 May',
      activities: [
        a(106, 'Train to Porto from Santa Apolónia', '08:15', 'Transport', 31),
        a(107, "Port tasting at Graham's", '15:30', 'Food', 35),
      ],
    },
    {
      label: 'Day 4',
      date: 'Fri 15 May',
      activities: [
        a(108, 'Tram 28 through Graça and Estrela', '10:00', 'Transport'),
        a(109, 'Fado dinner in Alfama', '20:30', 'Food'),
      ],
    },
  ],
} as Trip

const emptyTrip: Trip = { ...trip, days: trip.days.map((d) => ({ ...d, activities: [] })) }

const ok = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => body })

function stubFetch(loaded: Trip = trip) {
  const mock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const input = JSON.parse(String(init.body))
      return ok(a(110, input.name, input.time, input.kind), 201)
    }
    return ok(loaded)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

const renderPage = () => render(<TripPage tripId="lisbon-porto" />)

afterEach(() => vi.unstubAllGlobals())

describe('TripPage', () => {
  it('shows the heading and four day columns (AC 1, 2)', async () => {
    stubFetch()
    renderPage()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lisbon and Porto' }),
    ).toBeInTheDocument()
    for (const n of [1, 2, 3, 4]) {
      expect(screen.getByRole('region', { name: `Day ${n}` })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('region', { name: /^Day \d$/ })).toHaveLength(4)
  })

  it('filters by type with a live count (AC 3, 4)', async () => {
    stubFetch()
    renderPage()
    expect(await screen.findByText('9 activities')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Sights' }))
    expect(screen.getByText('2 activities')).toBeInTheDocument()
    expect(screen.getByText('Walk through Alfama to the Miradouro')).toBeInTheDocument()
    expect(screen.getByText('Belém Tower and pastéis de Belém')).toBeInTheDocument()
    expect(screen.queryByText('Dinner at Time Out Market')).not.toBeInTheDocument()
  })

  it('shows the budget summary (AC 5)', async () => {
    stubFetch()
    renderPage()
    expect(await screen.findByText('Spent of €1,850')).toBeInTheDocument()
    expect(screen.getByText('€1,240')).toBeInTheDocument()
  })

  it('opens the dialog with focus on the name, and Cancel closes it (AC 6, 7, 11)', async () => {
    stubFetch()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('validates an empty name (AC 8)', async () => {
    const fetchMock = stubFetch()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' }))
    expect(screen.getByText('Enter a name for this activity.')).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('adds an activity to Day 2 and shows a notice (AC 9, 10)', async () => {
    stubFetch()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    await user.type(screen.getByLabelText('Activity name'), 'Tram 28')
    await user.selectOptions(screen.getByLabelText('Day'), 'Day 2')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' }))
    expect(
      await within(screen.getByRole('region', { name: 'Day 2' })).findByText('Tram 28'),
    ).toBeInTheDocument()
    expect(screen.getByText('Activity added to Day 2')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a share notice (AC 12)', async () => {
    stubFetch()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Share trip' }))
    expect(screen.getByText('Link to Lisbon and Porto copied')).toBeInTheDocument()
  })

  it('shows the empty state (AC 13)', async () => {
    stubFetch(emptyTrip)
    renderPage()
    expect(await screen.findByText('No activities planned yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add an activity' })).toBeInTheDocument()
  })

  it('shows the error state and retries into loading (AC 14, 15)', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockReturnValueOnce(new Promise(() => {})),
    )
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load this trip')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(document.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
