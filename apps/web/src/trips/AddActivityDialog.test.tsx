import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TripItineraryPage from './TripItineraryPage'
import { sampleTrip } from './test-trip'
import type { Activity, NewActivityInput } from './trip.types'

const addActivityCalls: NewActivityInput[] = []
let addImpl: (input: NewActivityInput) => Promise<Activity>

vi.mock('./trip-api', () => ({
  fetchTrip: async () => sampleTrip(),
  addActivity: (_id: string, input: NewActivityInput) => {
    addActivityCalls.push(input)
    return addImpl(input)
  },
}))

beforeEach(() => {
  addActivityCalls.length = 0
  addImpl = async (input) => ({ id: 'NEW', title: input.title.trim(), time: input.time, kind: input.kind, cost: 0, done: false })
})

async function openDialog() {
  const opener = await screen.findByRole('button', { name: 'Add activity' })
  fireEvent.click(opener)
  return opener
}

const submit = () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' }))

describe('AddActivityDialog', () => {
  it('opens titled Add activity with focus on the name field (AC 8)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    await openDialog()
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
  })

  it('closes on Escape and returns focus to the opener (AC 9)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    const opener = await openDialog()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('keeps Tab inside the dialog', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    await openDialog()
    const dialog = screen.getByRole('dialog')
    const buttons = within(dialog).getAllByRole('button')
    buttons[buttons.length - 1].focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
    expect(buttons[buttons.length - 1]).toHaveFocus()
  })

  it('shows a message and stays open when the name is empty (AC 10)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    await openDialog()
    submit()
    expect(await screen.findByText('Enter a name for this activity.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(addActivityCalls).toHaveLength(0)
  })

  it('lists the new activity under the chosen day and shows a notice (AC 11, 12)', async () => {
    render(<TripItineraryPage id="TRIP-1" />)
    await openDialog()
    fireEvent.change(screen.getByLabelText('Activity name'), { target: { value: 'Fado night' } })
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '1' } })
    submit()
    const day2 = await screen.findByRole('region', { name: 'Day 2' })
    expect(await within(day2).findByText('Fado night')).toBeInTheDocument()
    expect(await screen.findByText('Activity added to Day 2')).toBeInTheDocument()
    expect(addActivityCalls[0]).toMatchObject({ dayIndex: 1, title: 'Fado night' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the dialog open with a message when saving fails', async () => {
    addImpl = () => Promise.reject(new Error('boom'))
    render(<TripItineraryPage id="TRIP-1" />)
    await openDialog()
    fireEvent.change(screen.getByLabelText('Activity name'), { target: { value: 'Fado night' } })
    submit()
    expect(await screen.findByText('We could not add this activity. Try again.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
