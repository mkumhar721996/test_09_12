import { afterEach, describe, expect, it, vi } from 'vitest'
import { addActivity, fetchTrip } from './trip-api'
import { formatEuro } from './format-euro'

afterEach(() => vi.unstubAllGlobals())

describe('fetchTrip', () => {
  it('reads the saved trip from the API (AC 17)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'TRIP-1' }) })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchTrip('TRIP-1')).resolves.toEqual({ id: 'TRIP-1' })
    expect(fetchMock).toHaveBeenCalledWith('/api/trips/TRIP-1')
  })

  it('throws on a non-2xx answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    await expect(fetchTrip('TRIP-1')).rejects.toThrow()
  })
})

describe('addActivity', () => {
  it('posts the activity and returns the saved one', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'A1' }) })
    vi.stubGlobal('fetch', fetchMock)
    const input = { title: 'Fado', dayIndex: 1, time: '19:00', kind: 'Food' as const }
    await expect(addActivity('TRIP-1', input)).resolves.toEqual({ id: 'A1' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/trips/TRIP-1/activities')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual(input)
  })
})

describe('formatEuro', () => {
  it('drops zero decimals and uses the euro sign (AC 2)', () => {
    expect(formatEuro(22)).toBe('€22')
    expect(formatEuro(1240)).toBe('€1,240')
  })
})
