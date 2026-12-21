import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import App from './App'

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('opens the Details page already in edit mode at /defects/:id/edit', async () => {
    const defect = {
      id: 'DEF-1',
      title: 'Login fails',
      description: 'Cannot sign in',
      component: 'Auth',
      severity: null,
      priority: null,
      project: 'Payroll',
      attachments: [],
      reporter: 'Amara Okafor',
      reportedAt: '2026-12-11',
      version: 1,
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/session')) return Response.json({ role: 'developer' })
        if (url.endsWith('/attachments')) return Response.json({ items: [], usedBytes: 0, limitBytes: 52428800 })
        return Response.json(defect)
      }),
    )
    window.history.replaceState(null, '', '/defects/DEF-1/edit')
    render(<App />)
    expect(await screen.findByLabelText('Title')).toHaveValue('Login fails')
  })
})
