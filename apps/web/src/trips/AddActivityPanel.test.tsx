import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { user } from '../defects/test-user'
import AddActivityPanel from './AddActivityPanel'

const days = [
  { id: '2027-03-01', label: 'Day 1' },
  { id: '2027-03-02', label: 'Day 2' },
]

function setup() {
  const onSaved = vi.fn()
  const onCancel = vi.fn()
  const fetchMock = vi.fn(async () =>
    Response.json({ id: 'ACT-1', tripId: 't1', name: 'Louvre', day: '2027-03-02', time: '09:00' }, { status: 201 }),
  )
  vi.stubGlobal('fetch', fetchMock)
  render(<AddActivityPanel tripId="t1" days={days} onSaved={onSaved} onCancel={onCancel} />)
  return { onSaved, onCancel, fetchMock }
}

const save = () => screen.getByRole('button', { name: 'Save activity' })

async function fill(fields: { name?: string; day?: string; time?: string }) {
  if (fields.name) await user.type(screen.getByLabelText('Activity name'), fields.name)
  if (fields.day) await user.selectOptions(screen.getByLabelText('Day'), fields.day)
  if (fields.time) await user.type(screen.getByLabelText('Time'), fields.time)
}

describe('AddActivityPanel', () => {
  beforeEach(() => vi.unstubAllGlobals())
  afterEach(() => vi.unstubAllGlobals())

  it('offers an empty placeholder then only the trip days (AC2)', () => {
    setup()
    expect(within(screen.getByLabelText('Day')).getAllByRole('option').map((o) => o.textContent)).toEqual([
      '',
      'Day 1',
      'Day 2',
    ])
  })

  it('shows Cancel and Save activity (AC7)', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(save()).toBeInTheDocument()
  })

  it.each([
    ['name', { day: '2027-03-02', time: '09:00' }],
    ['day', { name: 'Louvre', time: '09:00' }],
    ['time', { name: 'Louvre', day: '2027-03-02' }],
    ['whitespace-only name', { name: '   ', day: '2027-03-02', time: '09:00' }],
  ])('disables Save when %s is empty (AC8)', async (_label, fields) => {
    setup()
    await fill(fields)
    expect(save()).toBeDisabled()
  })

  it('enables Save once all three are filled (AC9)', async () => {
    setup()
    await fill({ name: 'Louvre', day: '2027-03-02', time: '09:00' })
    expect(save()).toBeEnabled()
  })

  it('posts the activity and reports it saved (AC3)', async () => {
    const { fetchMock, onSaved } = setup()
    await fill({ name: 'Louvre', day: '2027-03-02', time: '09:00' })
    await user.click(save())
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/trips/t1/activities',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Louvre', day: '2027-03-02', time: '09:00' }),
      }),
    )
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'ACT-1' })))
  })

  it('Cancel sends nothing (AC5)', async () => {
    const { fetchMock, onCancel, onSaved } = setup()
    await fill({ name: 'Louvre', day: '2027-03-02', time: '09:00' })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(fetchMock).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalled()
  })

  it('shows an error and keeps what was typed when saving fails', async () => {
    const { fetchMock, onSaved } = setup()
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 500 }))
    await fill({ name: 'Louvre', day: '2027-03-02', time: '09:00' })
    await user.click(save())
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Activity name')).toHaveValue('Louvre')
    expect(onSaved).not.toHaveBeenCalled()
  })
})
