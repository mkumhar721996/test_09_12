import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import TripsPage from './TripsPage'
import type { Trip } from './new-trip'

const paris: Trip = {
  id: 'paris',
  destination: 'Paris, France',
  startDate: '2028-07-05',
  endDate: '2028-07-10',
  days: 6,
}

function createLisbon() {
  fireEvent.change(screen.getByLabelText('Destination'), { target: { value: 'Lisbon' } })
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2028-07-05' } })
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2028-07-10' } })
}

describe('TripsPage > new trip', () => {
  it('opens the panel from the + button (AC1)', () => {
    render(<TripsPage initialTrips={[paris]} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    expect(screen.getByRole('dialog', { name: 'New trip' })).toBeInTheDocument()
  })

  it('opens the panel from the empty state (AC1)', () => {
    render(<TripsPage initialTrips={[]} />)
    expect(screen.getByText('No trips yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    expect(screen.getByRole('dialog', { name: 'New trip' })).toBeInTheDocument()
  })

  it('adds the new trip at the top of the list (AC4, AC5, AC6)', () => {
    render(<TripsPage initialTrips={[paris]} />)
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    createLisbon()
    fireEvent.click(screen.getByRole('button', { name: 'Create trip' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Lisbon')
    expect(items[0]).toHaveTextContent('5 – 10 July 2028 · 6 days')
    expect(screen.getByText('(2)')).toBeInTheDocument()
    expect(screen.getByText('Trip to Lisbon created')).toBeInTheDocument()
  })

  it('replaces the empty state once a trip is created (AC4)', () => {
    render(<TripsPage initialTrips={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    createLisbon()
    fireEvent.click(screen.getByRole('button', { name: 'Create trip' }))
    expect(screen.queryByText('No trips yet')).not.toBeInTheDocument()
    expect(within(screen.getByRole('list')).getByText('Lisbon')).toBeInTheDocument()
  })

  it('closes on Cancel without adding a trip, and reopens empty (AC7, AC8)', () => {
    render(<TripsPage initialTrips={[paris]} />)
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    fireEvent.change(screen.getByLabelText('Destination'), { target: { value: 'Lisbon' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Trips' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.queryByText('Lisbon')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New trip' }))
    expect(screen.getByLabelText('Destination')).toHaveValue('')
  })
})
