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
              { fileName: 'big.pdf', sizeBytes: 10.5 * MB, reason: 'size', message: 'It is 10.5 MB and the limit is 10 MB per file.' },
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
    expect(alert).toHaveTextContent('the limit is 10 MB per file')
    expect(screen.getByText('1 file attached')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Remove a.png' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('states the images-and-documents limit and offers documents in the file picker', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(listBody([]))))
    const { container } = render(<AttachmentsCard defectId="d1" canEdit />)
    await screen.findByText('No attachments')
    expect(screen.getByText(/Images and documents, up to 10 MB each\./)).toBeInTheDocument()
    expect(container.querySelector('input[type="file"]')?.getAttribute('accept')).toContain('.docx')
  })

  it('AC7: lists a 10 MB PDF after it is attached, with a DOC thumb from its content type', async () => {
    const pdf = { ...item('2', 'release-checklist.pdf', 10 * MB), contentType: 'application/pdf' }
    const png = { ...item('3', 'shot.png', MB), contentType: 'image/png' }
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json(listBody([png])))
        .mockResolvedValueOnce(json({ attached: [pdf], rejected: [] }, 201))
        .mockResolvedValueOnce(json(listBody([png, pdf]))),
    )
    const { container } = render(<AttachmentsCard defectId="DEF-1" canEdit />)
    await screen.findByText('shot.png')
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['x'], 'release-checklist.pdf')] },
    })
    expect(await screen.findByRole('button', { name: 'Remove release-checklist.pdf' })).toBeInTheDocument()
    const thumbs = Array.from(container.querySelectorAll('.att-thumb')).map((t) => t.textContent)
    expect(thumbs).toEqual(['IMG', 'DOC'])
  })

  it.each([
    ['AC8', 'big.png', 'size', 'It is 14 MB and the limit is 10 MB per file.'],
    ['AC9', 'installer.exe', 'type', 'Only images and documents can be attached. Convert it to a PDF or an image, then try again.'],
  ])('%s: reports %s as not attached', async (_ac, fileName, reason, message) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json(listBody([])))
        .mockResolvedValueOnce(json({ attached: [], rejected: [{ fileName, sizeBytes: 14 * MB, reason, message }] }, 201))
        .mockResolvedValueOnce(json(listBody([]))),
    )
    const { container } = render(<AttachmentsCard defectId="DEF-1" canEdit />)
    await screen.findByText('No attachments')
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['x'], fileName)] },
    })
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(`${fileName}`)
    expect(alert).toHaveTextContent(message)
    expect(screen.queryByRole('button', { name: `Remove ${fileName}` })).toBeNull()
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
