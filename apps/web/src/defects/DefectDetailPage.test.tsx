import { render, screen } from '@testing-library/react'
import { user } from './user'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DefectDetailPage from './DefectDetailPage'

const defect = {
  id: 'DEF-0139',
  title: 'Date picker ignores weekends',
  description: 'Saturday is accepted.',
  component: 'Web App / Leave requests',
  severity: null,
  priority: null,
  reporter: 'Amara Okafor',
  reportedAt: '9 Dec 2026',
  version: 1,
}

afterEach(() => vi.unstubAllGlobals())

describe('DefectDetailPage', () => {
  it('shows skeletons while loading, then Not set for empty ratings', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify(defect)))))
    const { container } = render(<DefectDetailPage id="DEF-0139" />)
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0)
    expect(await screen.findByRole('heading', { level: 1, name: defect.title })).toBeInTheDocument()
    expect(screen.getAllByText('Not set')).toHaveLength(2)
  })

  it('shows an error with a working Try again', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValue(new Response(JSON.stringify(defect)))
    vi.stubGlobal('fetch', fetchMock)
    render(<DefectDetailPage id="DEF-0139" />)
    expect(await screen.findByText('We could not open this defect')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: defect.title })).toBeInTheDocument()
  })
})
