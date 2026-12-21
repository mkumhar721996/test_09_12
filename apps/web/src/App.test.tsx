import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import App from './App'

describe('App', () => {
  afterEach(() => {
    window.history.pushState(null, '', '/')
    vi.unstubAllGlobals()
  })

  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('routes /defects/new to the log form, not a defect called "new"', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ reporter: 'Priya Kowalski', projects: [] })))
    window.history.pushState(null, '', '/defects/new')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Log a defect' })).toBeInTheDocument()
    expect(await screen.findByLabelText('Project')).toBeInTheDocument()
  })

  it('routes /defects to the defect list', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])))
    window.history.pushState(null, '', '/defects')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Defects' })).toBeInTheDocument()
    expect(await screen.findByText('No defects logged yet')).toBeInTheDocument()
  })
})
