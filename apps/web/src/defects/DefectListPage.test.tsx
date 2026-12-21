import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DefectListPage from './DefectListPage'
import type { Defect } from './defects-api'

const defect = (over: Partial<Defect> = {}): Defect => ({
  id: 'u1',
  displayId: 'DEF-1071',
  title: 'Card number accepts 20 digits',
  description: 'd',
  project: 'Checkout web',
  component: 'Payment form',
  severity: null,
  priority: null,
  reporter: 'Priya Kowalski',
  reportedAt: '2026-12-21T09:00:00.000Z',
  version: 1,
  ...over,
})

const respond = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body })
const fetchMock = vi.fn()

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('DefectListPage', () => {
  it('AC6/AC7/AC11: shows the new defect with reporter, Not set twice and the banner, fetched with no-store', async () => {
    fetchMock.mockResolvedValue(respond([defect()]))
    render(<DefectListPage justLogged={defect()} />)
    const row = (await screen.findByText('DEF-1071')).closest('tr') as HTMLElement
    expect(within(row).getByText('Priya Kowalski')).toBeInTheDocument()
    expect(within(row).getAllByText('Not set')).toHaveLength(2)
    expect(row).toHaveClass('row-new')
    expect(within(row).getByText('New')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'DEF-1071 logged. Reporter is Priya Kowalski. Severity and priority are not set yet; a tester will set them.',
    )
    expect(screen.getByText('1 defects, newest first')).toBeInTheDocument()
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store' })
    expect(within(row).getByRole('link', { name: 'Card number accepts 20 digits' })).toHaveAttribute('href', '/defects/u1')
  })

  it('shows the skeleton while loading', () => {
    fetchMock.mockReturnValue(new Promise(() => {}))
    render(<DefectListPage />)
    expect(screen.getByText('Loading defects…')).toBeInTheDocument()
  })

  it('shows the empty state', async () => {
    fetchMock.mockResolvedValue(respond([]))
    render(<DefectListPage />)
    expect(await screen.findByText('No defects logged yet')).toBeInTheDocument()
  })

  it('shows the error state and retries', async () => {
    fetchMock.mockResolvedValueOnce(respond({}, false)).mockResolvedValueOnce(respond([defect()]))
    render(<DefectListPage />)
    expect(await screen.findByText(/We couldn't load the defect list\./)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('DEF-1071')).toBeInTheDocument()
  })

  it('AC11: picks up a new defect after 15 s without a reload and keeps the rows', async () => {
    fetchMock.mockResolvedValueOnce(respond([defect()]))
    render(<DefectListPage />)
    await screen.findByText('DEF-1071')
    fetchMock.mockResolvedValueOnce(respond([defect({ id: 'u2', displayId: 'DEF-1072', title: 'Second' }), defect()]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(await screen.findByText('DEF-1072')).toBeInTheDocument()
    expect(screen.queryByText('Loading defects…')).not.toBeInTheDocument()
  })
})
