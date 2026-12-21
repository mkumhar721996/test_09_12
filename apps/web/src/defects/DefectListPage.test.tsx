import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DefectListPage from './DefectListPage'

const row = (displayId: string, title: string) => ({
  id: `uuid-${displayId}`,
  displayId,
  title,
  description: 'd',
  project: 'Checkout web',
  component: 'Cart',
  reporter: 'Priya Kowalski',
  severity: null,
  priority: null,
  reportedAt: '2026-12-21T10:00:00.000Z',
  version: 1,
})

const first = row('DEF-1071', 'Card number accepts 20 digits')

function mockList(...responses: (object[] | 'fail')[]) {
  let call = 0
  const fetchMock = vi.fn(async () => {
    const next = responses[Math.min(call++, responses.length - 1)]
    return next === 'fail' ? new Response('', { status: 500 }) : Response.json(next)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('DefectListPage', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('AC11: shows the logged defect with a success banner, fetched without caching', async () => {
    const fetchMock = mockList([first])
    render(<DefectListPage logged={first} />)
    expect(screen.getByText('Loading defects…')).toBeInTheDocument()
    expect(await screen.findByText('DEF-1071')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('DEF-1071 logged. Reporter is Priya Kowalski.')
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ cache: 'no-store' }))
    expect(screen.getByText('1 defects, newest first')).toBeInTheDocument()
  })

  it('AC6/AC7: shows the reporter and Not set for severity and priority', async () => {
    mockList([first])
    render(<DefectListPage />)
    await screen.findByText('DEF-1071')
    expect(screen.getByText('Priya Kowalski')).toBeInTheDocument()
    expect(screen.getAllByText('Not set')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Card number accepts 20 digits' })).toHaveAttribute('href', '/defects/uuid-DEF-1071')
  })

  it('AC11: a defect logged elsewhere appears after 15 seconds without a reload', async () => {
    mockList([first], [row('DEF-1072', 'Second defect'), first])
    render(<DefectListPage />)
    await screen.findByText('DEF-1071')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(await screen.findByText('DEF-1072')).toBeInTheDocument()
    expect(screen.getByText('DEF-1071')).toBeInTheDocument()
  })

  it('refetches when the tab becomes visible again', async () => {
    const fetchMock = mockList([first])
    render(<DefectListPage />)
    await screen.findByText('DEF-1071')
    fireEvent(document, new Event('visibilitychange'))
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })

  it('shows the empty state with a way to log a defect', async () => {
    mockList([])
    render(<DefectListPage />)
    expect(await screen.findByText('No defects logged yet')).toBeInTheDocument()
  })

  it('shows an error with Retry, and recovers', async () => {
    mockList('fail', [first])
    render(<DefectListPage />)
    expect(await screen.findByText(/We couldn't load the defect list\./)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('DEF-1071')).toBeInTheDocument()
  })
})
