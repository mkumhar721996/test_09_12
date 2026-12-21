import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import App from './App'

afterEach(() => {
  window.history.pushState(null, '', '/')
  vi.unstubAllGlobals()
})

const stubFetch = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ reporter: 'Priya Kowalski', projects: [] }) })),
  )

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('routes /defects/new to the log form, not to a defect called "new"', async () => {
    stubFetch()
    window.history.pushState(null, '', '/defects/new')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Log a defect' })).toBeInTheDocument()
  })

  it('routes /defects to the defect list', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => [] })))
    window.history.pushState(null, '', '/defects')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Defects' })).toBeInTheDocument()
    expect(await screen.findByText('No defects logged yet')).toBeInTheDocument()
  })
})
