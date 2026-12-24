import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AttachmentsCard } from './AttachmentsCard'

const MB = 1_048_576
const item = (id: string, fileName: string, sizeBytes: number) => ({
  id,
  fileName,
  sizeBytes,
  uploadedBy: 'Amara Okafor',
  createdAt: '2026-12-11T10:00:00.000Z',
})
const listBody = (items: ReturnType<typeof item>[]) => ({
  items,
  usedBytes: items.reduce((s, i) => s + i.sizeBytes, 0),
  limitBytes: 50 * MB,
})
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AttachmentsCard', () => {
  it('shows skeleton rows while loading, then the file names and count (AC 2)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(listBody([item('1', 'trace.log', 0.6 * MB)]))))
    const { container } = render(<AttachmentsCard defectId="d1" canEdit />)
    expect(container.querySelectorAll('.skeleton')).toHaveLength(3)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(await screen.findByText('trace.log')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Attachments \(1\)/ })).toBeInTheDocument()
    expect(screen.getByText(/0\.6 MB of 50 MB used on this defect, 49\.4 MB left/)).toBeInTheDocument()
  })

  it('shows the empty state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(listBody([]))))
    render(<AttachmentsCard defectId="d1" canEdit />)
    expect(await screen.findByText('No attachments')).toBeInTheDocument()
  })

  it('shows a load failure and Try again refetches', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({}, 500))
      .mockResolvedValueOnce(json(listBody([item('1', 'trace.log', MB)])))
    vi.stubGlobal('fetch', fetchMock)
    render(<AttachmentsCard defectId="d1" canEdit />)
    expect(await screen.findByText('We could not load the attachments')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('trace.log')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('uploads files and lists the attached and the rejected ones (AC 1, 4, 6, 9, 10)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(listBody([])))
      .mockResolvedValueOnce(
        json(
          {
            attached: [item('2', 'a.png', MB)],
            rejected: [
              { fileName: 'big.pdf', sizeBytes: 10.5 * MB, reason: 'size', message: 'It exceeds the 10 MB per-file limit.' },
            ],
          },
          201,
        ),
      )
      .mockResolvedValueOnce(json(listBody([item('2', 'a.png', MB)])))
    vi.stubGlobal('fetch', fetchMock)
    const { container } = render(<AttachmentsCard defectId="d1" canEdit />)
    await screen.findByText('No attachments')

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png'), new File(['y'], 'big.pdf')] } })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('1 file was not attached')
    expect(alert).toHaveTextContent('big.pdf')
    expect(alert).toHaveTextContent('10.5 MB')
    expect(alert).toHaveTextContent('10 MB per-file limit')
    expect(screen.getByText('1 file attached')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Remove a.png' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('is read-only without edit rights (AC 11, 12)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(listBody([item('1', 'trace.log', MB)]))))
    render(<AttachmentsCard defectId="d1" canEdit={false} />)
    await screen.findByText('trace.log')
    expect(screen.getByRole('button', { name: /add files/i })).toBeDisabled()
    expect(screen.getByText('You can view these files but not change them')).toBeInTheDocument()
    expect(screen.getByText('Not available for your role.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull()
  })

  it('asks before removing, keeps the file on Keep attachment, and removes on confirm (AC 3)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(listBody([item('1', 'trace.log', MB)])))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json(listBody([])))
    vi.stubGlobal('fetch', fetchMock)
    render(<AttachmentsCard defectId="d1" canEdit />)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove trace.log' }))

    const dialog = screen.getByRole('dialog', { name: 'Remove attachment?' })
    expect(dialog).toHaveTextContent('trace.log')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep attachment' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Remove trace.log' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove attachment' }))
    await waitFor(() => expect(screen.queryByText('trace.log', { selector: '.att-name' })).toBeNull())
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'DELETE' })
    expect(screen.getByText('trace.log removed')).toBeInTheDocument()
  })
})
