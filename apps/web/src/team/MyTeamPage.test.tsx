import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MyTeamPage from './MyTeamPage'

const members = [
  { id: '1', name: 'Amara Okafor', jobTitle: 'Senior accountant', employmentType: 'Full-time, permanent' },
  { id: '2', name: 'Tomasz Wieczorek', jobTitle: 'Payroll analyst', employmentType: 'Part-time, permanent' },
]

const respond = (directReports: unknown[]) =>
  vi.fn().mockResolvedValue({ ok: true, json: async () => ({ directReports }) })

afterEach(() => vi.unstubAllGlobals())

describe('MyTeamPage', () => {
  it('lists each direct report with name, job title and employment type', async () => {
    vi.stubGlobal('fetch', respond(members))
    render(<MyTeamPage />)
    expect(await screen.findByText('Amara Okafor')).toBeInTheDocument()
    expect(screen.getByText('Tomasz Wieczorek')).toBeInTheDocument()
    expect(screen.getByText('Senior accountant')).toBeInTheDocument()
    expect(screen.getByText('Part-time, permanent')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 direct reports')
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })

  it('uses the singular for one direct report', async () => {
    vi.stubGlobal('fetch', respond([members[0]]))
    render(<MyTeamPage />)
    expect(await screen.findByRole('status')).toHaveTextContent('1 direct report')
  })

  it('renders what the API returns and states what is not listed', async () => {
    vi.stubGlobal('fetch', respond(members))
    render(<MyTeamPage />)
    await screen.findByText('Amara Okafor')
    expect(screen.getByText(/People who report to your team members/)).toBeInTheDocument()
  })

  it('shows the empty state when there are no direct reports', async () => {
    vi.stubGlobal('fetch', respond([]))
    render(<MyTeamPage />)
    expect(await screen.findByRole('heading', { name: 'No direct reports assigned' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows a loading state while the request is pending', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<MyTeamPage />)
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull()
  })

  it('shows an error and refetches on Try again', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetchMock)
    render(<MyTeamPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load your team.")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })
})
