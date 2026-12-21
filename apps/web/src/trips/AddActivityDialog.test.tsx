import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { user } from '../defects/test-user'
import AddActivityDialog from './AddActivityDialog'
import { TripDay } from './trip-model'
import { NewActivityInput } from './trips-api'

const days: Pick<TripDay, 'index' | 'label'>[] = [
  { index: 0, label: 'Day 1' },
  { index: 1, label: 'Day 2' },
]

function Harness({ onSubmit }: { onSubmit: (input: NewActivityInput) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Add activity</button>
      {open && (
        <AddActivityDialog
          days={days}
          onCancel={() => setOpen(false)}
          onSubmit={async (input) => {
            await onSubmit(input)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

async function open(onSubmit = vi.fn(async () => {})) {
  render(<Harness onSubmit={onSubmit} />)
  const trigger = screen.getByRole('button', { name: 'Add activity' })
  trigger.focus()
  await user.click(trigger)
  return { trigger, onSubmit }
}

const form = () => screen.getByRole('dialog').querySelector('form') as HTMLFormElement

describe('AddActivityDialog', () => {
  it('opens as a dialog with focus on the name and Time 10:00 (AC 8, 9, 31)', async () => {
    await open()
    const dialog = screen.getByRole('dialog', { name: 'Add activity' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
    expect(screen.getByLabelText('Time')).toHaveValue('10:00')
  })

  it('closes with Cancel and returns focus to the opener (AC 10, 12)', async () => {
    const { trigger } = await open()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes with Escape and returns focus to the opener (AC 11, 12)', async () => {
    const { trigger } = await open()
    fireEvent.keyDown(screen.getByLabelText('Activity name'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('keeps Tab inside the dialog', async () => {
    await open()
    const submit = within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' })
    submit.focus()
    fireEvent.keyDown(submit, { key: 'Tab' })
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
    fireEvent.keyDown(screen.getByLabelText('Activity name'), { key: 'Tab', shiftKey: true })
    expect(submit).toHaveFocus()
  })

  it('shows the name message and focuses the name when it is blank (AC 13, 14)', async () => {
    const { onSubmit } = await open()
    await user.type(screen.getByLabelText('Activity name'), '   ')
    fireEvent.submit(form())
    expect(screen.getByText('Enter a name for this activity.')).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Activity name')).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('stays open when the time is cleared (AC 32)', async () => {
    const { onSubmit } = await open()
    await user.type(screen.getByLabelText('Activity name'), 'Fado')
    await user.clear(screen.getByLabelText('Time'))
    fireEvent.submit(form())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Enter a time for this activity.')).toBeInTheDocument()
  })

  it('submits the chosen day, time and type, then closes (AC 15, 16)', async () => {
    const { onSubmit } = await open()
    await user.type(screen.getByLabelText('Activity name'), '  Fado  ')
    await user.selectOptions(screen.getByLabelText('Day'), '1')
    await user.selectOptions(screen.getByLabelText('Type'), 'Food')
    fireEvent.submit(form())
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onSubmit).toHaveBeenCalledWith({ dayIndex: 1, title: 'Fado', time: '10:00', kind: 'Food' })
  })

  it('stays open and says so when saving fails', async () => {
    await open(vi.fn(async () => Promise.reject(new Error('boom'))))
    await user.type(screen.getByLabelText('Activity name'), 'Fado')
    fireEvent.submit(form())
    expect(await screen.findByText('We could not add this activity. Try again.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
