import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import OrganizationsPage from './OrganizationsPage'

const org = { id: 'A', name: 'Org A', address: '1 A St', admin: 'Ann' }

function mockFetch(...responses: (() => Promise<Response>)[]) {
  const fn = vi.fn()
  responses.forEach((r) => fn.mockImplementationOnce(r))
  vi.stubGlobal('fetch', fn)
  return fn
}
const ok = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))

afterEach(() => vi.unstubAllGlobals())

describe('OrganizationsPage', () => {
  it('shows rows from the API with the bearer token and a count caption', async () => {
    const fetchFn = mockFetch(ok([org]))
    render(<OrganizationsPage accessToken="tok" />)
    expect(await screen.findByText('Org A')).toBeInTheDocument()
    expect(screen.getByText('1 A St')).toBeInTheDocument()
    expect(screen.getByText('Ann')).toBeInTheDocument()
    expect(screen.getByText('1 organization')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Organizations' })).toBeInTheDocument()
    const init = fetchFn.mock.calls[0][1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  it('shows a loading skeleton first', () => {
    mockFetch(() => new Promise(() => {}))
    const { container } = render(<OrganizationsPage accessToken="tok" />)
    expect(container.querySelector('.skeleton')).not.toBeNull()
  })

  it('shows the empty state', async () => {
    mockFetch(ok([]))
    render(<OrganizationsPage accessToken="tok" />)
    expect(await screen.findByText(/No organizations to show/)).toBeInTheDocument()
  })

  it('shows an error and refetches on Try again', async () => {
    const fetchFn = mockFetch(() => Promise.resolve(new Response('', { status: 500 })), ok([org]))
    render(<OrganizationsPage accessToken="tok" />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Org A')).toBeInTheDocument()
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })
})
