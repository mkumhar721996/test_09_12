import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchOrganizationDetail } from './organization-detail'

afterEach(() => vi.unstubAllGlobals())

function stubFetch() {
  const fetchSpy = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'a' }) })
  vi.stubGlobal('fetch', fetchSpy)
  return fetchSpy
}

describe('fetchOrganizationDetail', () => {
  it('sends the Okta bearer token from the token source', async () => {
    const fetchSpy = stubFetch()
    await fetchOrganizationDetail('a', { getAccessToken: async () => 'fake-token' })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe('/organizations/a')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer fake-token')
  })

  it('sends no Authorization header when there is no token', async () => {
    const fetchSpy = stubFetch()
    await fetchOrganizationDetail('a', { getAccessToken: () => null })
    expect(new Headers(fetchSpy.mock.calls[0][1].headers).has('Authorization')).toBe(false)
  })

  it('rejects on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }))
    await expect(fetchOrganizationDetail('a')).rejects.toThrow('401')
  })
})
