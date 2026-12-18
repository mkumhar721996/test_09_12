import { afterEach, describe, expect, it, vi } from 'vitest'
import { DefectValidationError, createDefect, fetchOptions } from './defect-api'

const input = { title: 'T', description: 'D', project: 'P', component: 'C', severity: null, priority: null }

function stubFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

describe('createDefect', () => {
  it('posts the input as JSON and returns the stored defect (AC1)', async () => {
    const fn = stubFetch(201, { id: 'x', ...input })
    await expect(createDefect(input)).resolves.toMatchObject({ id: 'x' })
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/defects')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(input)
  })

  it('throws the field errors of a 400 (AC2)', async () => {
    stubFetch(400, { message: 'no', fieldErrors: { title: 'Title is required.' } })
    const error = await createDefect(input).catch((e) => e)
    expect(error).toBeInstanceOf(DefectValidationError)
    expect(error.fieldErrors).toEqual({ title: 'Title is required.' })
  })

  it('throws a generic error for other failures', async () => {
    stubFetch(500, {})
    const error = await createDefect(input).catch((e) => e)
    expect(error).not.toBeInstanceOf(DefectValidationError)
    expect(error).toBeInstanceOf(Error)
  })
})

describe('fetchOptions', () => {
  it('returns the projects', async () => {
    stubFetch(200, { projects: [{ name: 'P', components: ['C'] }] })
    await expect(fetchOptions()).resolves.toEqual({ projects: [{ name: 'P', components: ['C'] }] })
  })

  it('throws when the options cannot be loaded', async () => {
    stubFetch(500, {})
    await expect(fetchOptions()).rejects.toThrow()
  })
})
