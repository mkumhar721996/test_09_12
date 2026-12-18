import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import App from './App'

const fetchDefect = vi.fn()
vi.mock('./defects/defect-api', async () => {
  const actual = await vi.importActual<typeof import('./defects/defect-api')>('./defects/defect-api')
  return {
    ...actual,
    fetchDefect: (id: string) => fetchDefect(id),
    fetchOptions: () => new Promise(() => {}),
  }
})

afterEach(() => {
  window.history.pushState({}, '', '/')
  fetchDefect.mockReset()
})

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('renders the create form at /defects/new without loading a defect', () => {
    window.history.pushState({}, '', '/defects/new')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Report a defect' })).toBeInTheDocument()
    expect(fetchDefect).not.toHaveBeenCalled()
  })
})
