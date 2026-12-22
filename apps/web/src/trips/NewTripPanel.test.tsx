import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import NewTripPanel from './NewTripPanel'

function setup() {
  const onCreate = vi.fn()
  const onCancel = vi.fn()
  render(<NewTripPanel onCreate={onCreate} onCancel={onCancel} />)
  return { onCreate, onCancel }
}

function fill(destination: string, start: string, end: string) {
  fireEvent.change(screen.getByLabelText('Destination'), { target: { value: destination } })
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: start } })
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: end } })
}

const createBtn = () => screen.getByRole('button', { name: 'Create trip' })

describe('NewTripPanel', () => {
  it('shows the fields and both buttons (AC1)', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'New trip' })).toBeInTheDocument()
    expect(screen.getByLabelText('Destination')).toHaveFocus()
    expect(screen.getByLabelText('Start date')).toBeInTheDocument()
    expect(screen.getByLabelText('End date')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(createBtn()).toBeInTheDocument()
  })

  it('disables Create trip until all three fields are filled (AC2)', () => {
    setup()
    expect(createBtn()).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Destination'), { target: { value: 'Lisbon' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2028-07-05' } })
    expect(createBtn()).toBeDisabled()
  })

  it('enables Create trip for a valid and a same-day range (AC3)', () => {
    setup()
    fill('Lisbon', '2028-07-05', '2028-07-10')
    expect(createBtn()).toBeEnabled()
    fill('Lisbon', '2028-07-05', '2028-07-05')
    expect(createBtn()).toBeEnabled()
  })

  it('disables Create trip and shows an error when end is before start (AC9, AC10)', () => {
    setup()
    fill('Lisbon', '2028-07-10', '2028-07-05')
    expect(createBtn()).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('End date must be on or after the start date.')
    expect(screen.getByLabelText('End date')).toHaveAccessibleDescription(/End date must be/)
    expect(screen.getByLabelText('End date')).toBeInvalid()
  })

  it('shows no error for a valid range or an empty end date', () => {
    setup()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fill('Lisbon', '2028-07-10', '')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fill('Lisbon', '2028-07-05', '2028-07-10')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('calls onCreate with the entered values (AC4, AC5)', () => {
    const { onCreate } = setup()
    fill('Lisbon', '2028-07-05', '2028-07-10')
    fireEvent.click(createBtn())
    expect(onCreate).toHaveBeenCalledWith({
      destination: 'Lisbon',
      startDate: '2028-07-05',
      endDate: '2028-07-10',
    })
  })

  it('calls onCancel from Cancel, Escape and the backdrop without creating (AC7)', () => {
    const { onCreate, onCancel } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(2)
    fireEvent.click(document.querySelector('.backdrop')!)
    expect(onCancel).toHaveBeenCalledTimes(3)
    expect(onCreate).not.toHaveBeenCalled()
  })
})
