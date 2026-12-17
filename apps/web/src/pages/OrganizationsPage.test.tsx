import { render, screen, within, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import App from '../App'

const orgs = [
  { id: 'a', name: 'Riverside Community Trust' },
  { id: 'c', name: 'Harbour Lights Foundation' },
]

function answer(body: unknown, ok = true) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => body }))
}

afterEach(() => vi.unstubAllGlobals())

describe('OrganizationsPage', () => {
  it('lists exactly what the API returns (AC1-3)', async () => {
    answer(orgs)
    render(<App />)
    await screen.findByText('Riverside Community Trust')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText('Hillcrest Youth Charity')).not.toBeInTheDocument()
    expect(screen.getByText('2 organizations')).toBeInTheDocument()
  })

  it('opens the detail panel from the "..." button (AC4)', async () => {
    answer(orgs)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open details for Riverside Community Trust' }))
    const panel = screen.getByRole('region', { name: 'Organization details' })
    expect(within(panel).getByText('Riverside Community Trust')).toBeInTheDocument()
  })

  it('offers only one action per row and no menu (AC5)', async () => {
    answer(orgs)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open details for Riverside Community Trust' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
    for (const row of screen.getAllByRole('listitem')) {
      expect(within(row).getAllByRole('button')).toHaveLength(1)
    }
  })

  it('closes the panel with Close', async () => {
    answer(orgs)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open details for Riverside Community Trust' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('region', { name: 'Organization details' })).not.toBeInTheDocument()
  })

  it('shows the empty state with no create action (AC8, AC9)', async () => {
    answer([])
    render(<App />)
    expect(await screen.findByText('No organizations')).toBeInTheDocument()
    expect(screen.getByText('There are no organizations to show for your role right now.')).toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByText(/create|new|add/i)).not.toBeInTheDocument()
  })

  it('shows a loading indicator while loading (AC10)', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<App />)
    expect(screen.getByRole('status', { name: 'Loading organizations' })).toHaveAttribute('aria-busy', 'true')
  })

  it('shows an error and retries', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('down')))
    render(<App />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    answer(orgs)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Riverside Community Trust')).toBeInTheDocument()
  })
})
