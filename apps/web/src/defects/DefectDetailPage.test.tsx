import { render, screen } from '@testing-library/react'
import { user } from './test-user'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const defect = {
  id: 'DEF-0139',
  title: 'Leave request date picker ignores weekends setting',
  description: 'The picker accepts a Saturday.',
  component: 'Web App / Leave requests',
  severity: null,
  priority: null,
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-09',
  version: 1,
}

beforeEach(() => {
  window.location.hash = '#/defects/DEF-0139'
})
afterEach(() => vi.unstubAllGlobals())

describe('DefectDetailPage', () => {
  it('shows skeletons while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const { container } = render(<App />)
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
  })

  it('shows Not set for a null severity and priority', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(defect)))
    render(<App />)
    expect(await screen.findByRole('heading', { name: defect.title })).toBeInTheDocument()
    expect(screen.getAllByText('Not set')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Edit defect' })).toBeInTheDocument()
  })

  it('shows an error with a working Try again', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockImplementation(async () => Response.json(defect))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(await screen.findByText('We could not open this defect')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: defect.title })).toBeInTheDocument()
  })
})
