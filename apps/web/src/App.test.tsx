import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'

vi.mock('chart.js', () => {
  class Chart {
    static register() {}
    destroy() {}
  }
  const stub = class {}
  return { Chart, LineController: stub, LineElement: stub, PointElement: stub, LinearScale: stub, CategoryScale: stub, Filler: stub }
})

describe('App', () => {
  it('renders the heading', async () => {
    window.history.pushState(null, '', '/')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
  })

  it('AC22 View SIP detail shows the SIP detail screen', async () => {
    window.history.pushState(null, '', '/')
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'View SIP detail' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'SIP detail' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeNull()
    expect(window.location.pathname).toBe('/sip')
  })
})
