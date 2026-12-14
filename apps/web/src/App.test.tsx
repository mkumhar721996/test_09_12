import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows the trip itinerary heading', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'lisbon-porto',
          name: 'Lisbon and Porto',
          dates: '12–16 May',
          travellers: [],
          budget: 1850,
          spent: 1240,
          days: [{ label: 'Day 1', date: 'Tue 12 May', activities: [] }],
        }),
      }),
    )
    render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lisbon and Porto' }),
    ).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
