import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import DefectDetailPage from './DefectDetailPage'
import { DefectNotFoundError, fetchDefect } from './defect-api'
import type { Defect } from './defect.types'

// Plain function instead of vi.fn: vitest's call tracking leaves rejected promises unhandled.
type Fetch = typeof fetchDefect
let impl: Fetch = () => new Promise(() => {})
const calls: string[] = []

vi.mock('./defect-api', async () => {
  const actual = await vi.importActual<typeof import('./defect-api')>('./defect-api')
  return {
    ...actual,
    fetchDefect: (id: string) => {
      calls.push(id)
      return impl(id)
    },
  }
})

const mocked = {
  mockResolvedValue: (d: Defect) => void (impl = async () => d),
  mockImplementation: (fn: Fetch) => void (impl = fn),
  mockReturnValue: (p: Promise<Defect>) => void (impl = () => p),
}

const base: Defect = {
  id: 'DEF-1',
  title: 'Login fails',
  description: 'Cannot sign in with valid credentials',
  severity: 'High',
  priority: 'Medium',
  project: 'Payroll portal',
  component: 'Auth',
  status: 'In Progress',
  attachments: [
    { id: 'a1', fileName: 'trace.log', contentType: 'text/plain', sizeBytes: 2048 },
    { id: 'a2', fileName: 'shot.png', contentType: 'image/png', sizeBytes: 1048576 },
  ],
}

beforeEach(() => {
  calls.length = 0
})

describe('DefectDetailPage', () => {
  it('shows all reported details (AC 1, 4)', async () => {
    mocked.mockResolvedValue(base)
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByRole('heading', { level: 1, name: /Login fails/ })).toBeInTheDocument()
    expect(screen.getByText('Cannot sign in with valid credentials')).toBeInTheDocument()
    expect(screen.getByText('Payroll portal')).toBeInTheDocument()
    expect(screen.getByText('Auth')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(calls).toEqual(['DEF-1'])
  })

  it('shows the current status (AC 7)', async () => {
    mocked.mockResolvedValue(base)
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByText('Status')).toBeInTheDocument()
    expect(screen.getByText('In Progress')).toBeInTheDocument()
  })

  it('lists attachments (AC 2)', async () => {
    mocked.mockResolvedValue(base)
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByText('trace.log')).toBeInTheDocument()
    expect(screen.getByText('shot.png')).toBeInTheDocument()
  })

  it('shows No attachments when empty (AC 6)', async () => {
    mocked.mockResolvedValue({ ...base, attachments: [] })
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByText('No attachments')).toBeInTheDocument()
  })

  it('shows Not set for missing severity and priority (AC 7, 8)', async () => {
    mocked.mockResolvedValue({ ...base, severity: null, priority: null })
    render(<DefectDetailPage id="DEF-1" />)
    await screen.findByRole('heading', { level: 1 })
    for (const label of ['Severity', 'Priority']) {
      const row = screen.getByText(label).closest('div')!
      expect(within(row).getByText('Not set')).toBeInTheDocument()
    }
  })

  it('shows not-found message (AC 3)', async () => {
    mocked.mockImplementation(async () => {
      throw new DefectNotFoundError()
    })
    render(<DefectDetailPage id="NOPE" />)
    expect(await screen.findByText('Defect not found')).toBeInTheDocument()
  })

  it('shows an alert with retry on other errors', async () => {
    mocked.mockImplementation(async () => {
      throw new Error('boom')
    })
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('offers an Edit defect link to the edit page', async () => {
    mocked.mockResolvedValue(base)
    render(<DefectDetailPage id="DEF-1" />)
    const link = await screen.findByRole('button', { name: 'Edit defect' })
    expect(link).toHaveAttribute('href', '/defects/DEF-1/edit')
  })

  it('shows the toast it is given', async () => {
    mocked.mockResolvedValue(base)
    render(<DefectDetailPage id="DEF-1" toast="Changes to DEF-1 saved" />)
    expect(await screen.findByText('Changes to DEF-1 saved')).toBeInTheDocument()
  })

  it('shows a skeleton while loading', () => {
    mocked.mockReturnValue(new Promise(() => {}))
    const { container } = render(<DefectDetailPage id="DEF-1" />)
    expect(container.querySelector('.skeleton')).toBeInTheDocument()
  })

  it('shows only the new defect after the id changes (AC 5)', async () => {
    mocked.mockImplementation(async (id) =>
      id === 'A'
        ? { ...base, id: 'A', title: 'Title of A', attachments: [{ id: 'x', fileName: 'a-file.txt', contentType: 'text/plain', sizeBytes: 1 }] }
        : { ...base, id: 'B', title: 'Title of B', attachments: [{ id: 'y', fileName: 'b-file.txt', contentType: 'text/plain', sizeBytes: 1 }] },
    )
    const { rerender } = render(<DefectDetailPage id="A" />)
    await screen.findByText('a-file.txt')
    rerender(<DefectDetailPage id="B" />)
    expect(screen.queryByText('Title of A')).not.toBeInTheDocument()
    expect(await screen.findByText('b-file.txt')).toBeInTheDocument()
    expect(screen.queryByText('a-file.txt')).not.toBeInTheDocument()
    expect(screen.queryByText('Title of A')).not.toBeInTheDocument()
  })
})
