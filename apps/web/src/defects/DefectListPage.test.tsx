import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import DefectListPage from './DefectListPage'

type Row = { id: string; title: string; description: string; status: string }
const rows: Row[] = [
  { id: 'DEF-1', title: 'Checkout fails on save', description: 'x', status: 'Open' },
  { id: 'DEF-2', title: 'Login error', description: 'y', status: 'Open' },
  { id: 'DEF-3', title: 'Checkout crash on load', description: 'z', status: 'Closed' },
]

let urls: string[]
let respond: (url: URL) => Promise<Row[]>

const answerFromRows = async (url: URL) => {
  const q = (url.searchParams.get('q') ?? '').toLowerCase()
  const status = url.searchParams.get('status')
  return rows.filter(
    (r) => (!status || r.status === status) && q.split(/\s+/).every((w) => r.title.toLowerCase().includes(w)),
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  urls = []
  respond = answerFromRows
  vi.stubGlobal('fetch', (input: string) => {
    urls.push(input)
    return respond(new URL(input, 'http://localhost')).then((body) => ({ ok: true, json: async () => body }))
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(250)))
const type = async (value: string) => {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search defects' }), { target: { value } })
  await settle()
}

describe('DefectListPage > search', () => {
  it('AC1/AC13: lists only matching defects as the user types, without Enter', async () => {
    render(<DefectListPage />)
    await settle()
    expect(screen.getByText('Login error')).toBeInTheDocument()
    await type('Checkout fails on save')
    expect(screen.getByText('Checkout fails on save')).toBeInTheDocument()
    expect(screen.queryByText('Login error')).toBeNull()
    expect(urls.at(-1)).toContain('q=Checkout+fails+on+save')
  })

  it('AC6: sends the status filter and the search term in one request', async () => {
    render(<DefectListPage />)
    await settle()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Open' } })
    await settle()
    await type('Checkout')
    expect(urls.at(-1)).toContain('status=Open')
    expect(urls.at(-1)).toContain('q=Checkout')
    expect(screen.queryByText('Checkout crash on load')).toBeNull()
  })

  it('AC9/AC10: shows the empty-result message and a Clear search button', async () => {
    render(<DefectListPage />)
    await settle()
    await type('zzz-no-match')
    expect(screen.getByText(/No defects match/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument()
  })

  it('AC11: Clear search empties the box and reloads without q, keeping the filter', async () => {
    render(<DefectListPage />)
    await settle()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Open' } })
    await settle()
    await type('zzz-no-match')
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    await settle()
    expect(screen.getByRole('searchbox', { name: 'Search defects' })).toHaveValue('')
    expect(urls.at(-1)).not.toContain('q=')
    expect(urls.at(-1)).toContain('status=Open')
    expect(screen.getByText('Login error')).toBeInTheDocument()
  })

  it('keeps the later result when an earlier response arrives last', async () => {
    let releaseFirst: (r: Row[]) => void = () => {}
    render(<DefectListPage />)
    await settle()
    respond = () => new Promise((resolve) => (releaseFirst = resolve))
    await type('Checkout')
    respond = answerFromRows
    await type('Login')
    await act(async () => releaseFirst(rows.filter((r) => r.title.startsWith('Checkout'))))
    expect(screen.getByText('Login error')).toBeInTheDocument()
    expect(screen.queryByText('Checkout fails on save')).toBeNull()
  })
})
