import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getEmployee,
  getMyEmployee,
  NotFoundError,
  setAccessTokenSource,
  updateMyContact,
} from './employeeApi'

function stubFetch(status: number, body: unknown = {}) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

describe('employeeApi', () => {
  it('sends the bearer token from the injected source', async () => {
    setAccessTokenSource(() => 'fake-token')
    const fetchFn = stubFetch(200, { name: 'Amara Okafor' })
    expect(await getMyEmployee()).toEqual({ name: 'Amara Okafor' })
    expect(fetchFn).toHaveBeenCalledWith(
      '/me/employee',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }) }),
    )
  })

  it('rejects with NotFoundError on 404', async () => {
    stubFetch(404)
    await expect(getEmployee('emp-other')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('patches only the contact fields', async () => {
    const fetchFn = stubFetch(200, {})
    const contact = { phone: '+234 1', personalEmail: 'new@example.org', address: '1 High St' }
    await updateMyContact(contact)
    expect(fetchFn).toHaveBeenCalledWith(
      '/me/employee/contact',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify(contact) }),
    )
  })

  it('throws on other failures', async () => {
    stubFetch(500)
    await expect(getMyEmployee()).rejects.toThrow('status 500')
  })
})
