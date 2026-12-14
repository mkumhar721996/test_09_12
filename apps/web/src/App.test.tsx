import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'

vi.mock('chart.js')

describe('App', () => {
  it('renders the heading', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
  })
})
