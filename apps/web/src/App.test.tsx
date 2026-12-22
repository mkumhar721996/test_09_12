import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })

  it('routes /trips to the Trips screen where the new-trip panel opens', () => {
    window.history.pushState({}, '', '/trips')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Trips' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    window.history.pushState({}, '', '/')
  })
})
