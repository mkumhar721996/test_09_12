import { afterEach, describe, expect, it, vi } from 'vitest'
import { listAttachments, removeAttachment, uploadAttachments } from './attachmentsApi'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => vi.unstubAllGlobals())

describe('attachmentsApi', () => {
  it('lists the attachments of a defect', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ items: [], usedBytes: 0, limitBytes: 52428800 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(listAttachments('d1')).resolves.toEqual({ items: [], usedBytes: 0, limitBytes: 52428800 })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/defects/d1/attachments')
  })

  it('throws when the list cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({}, 500)))
    await expect(listAttachments('d1')).rejects.toThrow()
  })

  it('posts every file in the "files" field of a multipart body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ attached: [], rejected: [] }, 201))
    vi.stubGlobal('fetch', fetchMock)
    await uploadAttachments('d1', [new File(['a'], 'a.png'), new File(['b'], 'b.pdf')])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/defects/d1/attachments')
    expect(init.method).toBe('POST')
    expect((init.body as FormData).getAll('files').map((f) => (f as File).name)).toEqual(['a.png', 'b.pdf'])
  })

  it('sends DELETE when removing and throws on a refusal', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await removeAttachment('d1', 'a1')
    expect(fetchMock).toHaveBeenCalledWith('/api/defects/d1/attachments/a1', expect.objectContaining({ method: 'DELETE' }))

    fetchMock.mockResolvedValueOnce(json({}, 403))
    await expect(removeAttachment('d1', 'a1')).rejects.toThrow()
  })
})
