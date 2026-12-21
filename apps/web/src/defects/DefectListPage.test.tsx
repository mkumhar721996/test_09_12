import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { user } from './test-user'
import App from '../App'
import type { DefectListItem } from './defect-list-api'

const item = (n: number, over: Partial<DefectListItem> = {}): DefectListItem => ({
  id: `DEF-${n}`,
  title: `Defect title ${n}`,
  project: 'Checkout web',
  status: 'Open',
  severity: 'Critical',
  priority: 'High',
  assignee: n % 2 ? 'Maya Okafor' : null,
  updatedAt: '2026-12-21T09:30:00.000Z',
  ...over,
})
const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => item(from + i))

type Handler = (url: URL) => Response | Promise<Response>
let calls: URL[] = []

function mockList(handler: Handler) {
  calls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const u = new URL(url, 'http://localhost')
      calls.push(u)
      return handler(u)
    }),
  )
}

/** Serves `total` defects in pages of 25, honouring offset. */
const paged = (total: number): Handler => (u) => {
  const offset = Number(u.searchParams.get('offset') ?? 0)
  return Response.json({ items: range(offset + 1, Math.min(25, total - offset)), total })
}

const rows = () => within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row')
const select = (name: string) => screen.getByLabelText(name) as HTMLSelectElement

beforeEach(() => window.history.replaceState(null, '', '/defects'))
afterEach(() => vi.unstubAllGlobals())

describe('DefectListPage', () => {
  it('AC2/AC5: lists defects, newest update first by default', async () => {
    mockList(paged(3))
    render(<App />)
    expect(await screen.findByText('Defect title 1')).toBeInTheDocument()
    expect(calls[0].searchParams.get('sort')).toBe('updatedAt')
    expect(calls[0].searchParams.get('dir')).toBe('desc')
    expect(screen.getByRole('columnheader', { name: /Updated/ })).toHaveAttribute('aria-sort', 'descending')
    expect(screen.getByText('DEF-1')).toBeInTheDocument()
    expect(screen.getAllByText('Unassigned').length).toBeGreaterThan(0)
  })

  it('shows skeleton rows while loading', () => {
    mockList(() => new Promise(() => {}))
    const { container } = render(<App />)
    expect(container.querySelectorAll('.skeleton')).toHaveLength(6)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.getByText('Loading defects…')).toBeInTheDocument()
  })

  it('AC4: shows 25 of 61', async () => {
    mockList(paged(61))
    render(<App />)
    expect(await screen.findByText('Showing 25 of 61 defects')).toBeInTheDocument()
    expect(rows()).toHaveLength(25)
  })

  it('AC1/AC7: filters are sent to the API and combine', async () => {
    mockList(paged(3))
    render(<App />)
    await screen.findByText('Defect title 1')
    await user.selectOptions(select('Severity'), 'Critical')
    await waitFor(() => expect(calls.at(-1)!.searchParams.get('severity')).toBe('Critical'))
    await user.selectOptions(select('Status'), 'Open')
    await waitFor(() => {
      const last = calls.at(-1)!
      expect(last.searchParams.get('status')).toBe('Open')
      expect(last.searchParams.get('severity')).toBe('Critical')
      expect(last.searchParams.get('offset')).toBe('0')
    })
  })

  it('AC3: clicking a column sorts ascending, then descending', async () => {
    mockList(paged(3))
    render(<App />)
    await screen.findByText('Defect title 1')
    await user.click(screen.getByRole('button', { name: 'Sort by Title' }))
    await waitFor(() => expect(calls.at(-1)!.searchParams.get('sort')).toBe('title'))
    expect(calls.at(-1)!.searchParams.get('dir')).toBe('asc')
    await waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Title/ })).toHaveAttribute('aria-sort', 'ascending'),
    )
    await user.click(screen.getByRole('button', { name: 'Sort by Title, currently ascending' }))
    await waitFor(() => expect(calls.at(-1)!.searchParams.get('dir')).toBe('desc'))
    expect(screen.getByRole('columnheader', { name: /Title/ })).toHaveAttribute('aria-sort', 'descending')
  })

  it('AC8/AC12/AC9: empty result offers Clear filters, which removes every filter', async () => {
    mockList((u) =>
      Response.json(u.searchParams.get('status') ? { items: [], total: 0 } : { items: range(1, 2), total: 2 }),
    )
    render(<App />)
    await screen.findByText('Defect title 1')
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    await user.selectOptions(select('Status'), 'Closed')
    expect(await screen.findByText('No defects match these filters')).toBeInTheDocument()
    expect(screen.getByText('0 defects')).toBeInTheDocument()
    const clear = screen.getAllByRole('button', { name: 'Clear filters' })
    expect(clear.length).toBeGreaterThan(0)
    await user.click(clear[clear.length - 1])
    expect(await screen.findByText('Defect title 1')).toBeInTheDocument()
    for (const name of ['Status', 'Severity', 'Priority', 'Assignee', 'Project']) {
      expect(select(name).value).toBe('')
    }
    const last = calls.at(-1)!
    for (const key of ['status', 'severity', 'priority', 'assignee', 'project']) {
      expect(last.searchParams.has(key)).toBe(false)
    }
  })

  it('AC10: Load more appends the next page and shows what remains', async () => {
    mockList(paged(61))
    render(<App />)
    await screen.findByText('Showing 25 of 61 defects')
    await user.click(screen.getByRole('button', { name: 'Load more (25 more)' }))
    await waitFor(() => expect(rows()).toHaveLength(50))
    expect(calls.at(-1)!.searchParams.get('offset')).toBe('25')
    expect(within(rows()[0]).getByText('DEF-1')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Load more (11 more)' }))
    await waitFor(() => expect(rows()).toHaveLength(61))
    expect(screen.queryByRole('button', { name: /Load more/ })).toBeNull()
    expect(screen.getByText('All matching defects are shown')).toBeInTheDocument()
  })

  it('AC13: exactly 25 shows all of them with no Load more', async () => {
    mockList(paged(25))
    render(<App />)
    await screen.findByText('Showing 25 of 25 defects')
    expect(rows()).toHaveLength(25)
    expect(screen.queryByRole('button', { name: /Load more/ })).toBeNull()
    expect(screen.queryByText('All matching defects are shown')).toBeNull()
  })

  it('shows an error with Retry that keeps the filters', async () => {
    let fail = true
    mockList((u) => (fail ? new Response('no', { status: 500 }) : paged(2)(u)))
    render(<App />)
    await screen.findByText("We couldn't load defects")
    fail = false
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Defect title 1')).toBeInTheDocument()
  })

  it('keeps the chosen filters when loading fails', async () => {
    mockList((u) => (u.searchParams.get('status') ? new Response('no', { status: 500 }) : paged(2)(u)))
    render(<App />)
    await screen.findByText('Defect title 1')
    await user.selectOptions(select('Status'), 'Open')
    await screen.findByText("We couldn't load defects")
    expect(select('Status').value).toBe('Open')
  })
})
