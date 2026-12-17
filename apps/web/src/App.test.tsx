import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import App from './App'

afterEach(() => vi.unstubAllGlobals())

describe('App', () => {
  it('the logo returns from the detail panel to the list (AC6)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [{ id: 'a', name: 'Riverside Community Trust' }] }),
    )
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open details for Riverside Community Trust' }))
    expect(screen.getByRole('region', { name: 'Organization details' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Product, back to Organizations' }))
    expect(screen.queryByRole('region', { name: 'Organization details' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()
  })
})
