import { cleanup, render, screen, within, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OrganizationDetailPanel } from './OrganizationDetailPanel'
import { fetchOrganizationDetail, type OrganizationDetail } from './organization-detail'

vi.mock('./organization-detail', () => ({ fetchOrganizationDetail: vi.fn() }))

const fetchMock = vi.mocked(fetchOrganizationDetail)

const base: OrganizationDetail = {
  id: 'a',
  name: 'Riverside Community Trust',
  address: '14 Mill Lane, Leeds LS1 4AB',
  admin: 'Priya Shah',
  createdBy: 'WFC Admin',
  createdAt: '2026-03-03',
  fundraisingConsultant: {
    name: 'Daniel Ortiz',
    email: 'd.ortiz@example.org',
    phone: '+44 113 000 0000',
  },
}

function renderPanel(detail: OrganizationDetail = base, onClose = vi.fn()) {
  fetchMock.mockResolvedValue(detail)
  const view = render(<OrganizationDetailPanel organizationId="a" onClose={onClose} />)
  return { ...view, onClose }
}

const fcLines = () =>
  Array.from(document.querySelectorAll('.fc-lines p')).map((p) => p.textContent)

beforeEach(() => {
  fetchMock.mockReset()
})

afterEach(cleanup)

describe('OrganizationDetailPanel', () => {
  it('AC1: shows the panel and Close calls onClose', async () => {
    const { onClose } = renderPanel()
    expect(await screen.findByRole('region', { name: 'Organization details' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows skeletons while loading', () => {
    fetchMock.mockReturnValue(new Promise(() => {}))
    render(<OrganizationDetailPanel organizationId="a" onClose={vi.fn()} />)
    expect(document.querySelector('.skeleton')).toBeInTheDocument()
  })

  it('shows an error with a retry that loads again', async () => {
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    render(<OrganizationDetailPanel organizationId="a" onClose={vi.fn()} />)
    expect(await screen.findByText(/We could not load these organization details/)).toBeInTheDocument()
    fetchMock.mockResolvedValue(base)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('region', { name: 'Organization details' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('AC2: shows organization, address, admin and created by', async () => {
    renderPanel()
    await screen.findByRole('region', { name: 'Organization details' })
    expect(screen.getByText('Organization').nextElementSibling).toHaveTextContent('Riverside Community Trust')
    expect(screen.getByText('Address').nextElementSibling).toHaveTextContent('14 Mill Lane, Leeds LS1 4AB')
    expect(screen.getByText('Admin').nextElementSibling).toHaveTextContent('Priya Shah')
    expect(screen.getByText('Created by').nextElementSibling).toHaveTextContent('WFC Admin, 3 March 2026')
  })

  it('AC3: shows name, email and phone on separate lines in order', async () => {
    renderPanel()
    await screen.findByRole('group', { name: 'Fundraising Consultant' })
    expect(fcLines()).toEqual([
      'Name: Daniel Ortiz',
      'Email: d.ortiz@example.org',
      'Phone: +44 113 000 0000',
    ])
  })

  it('AC4: shows Unassigned in muted text', async () => {
    renderPanel({ ...base, fundraisingConsultant: null })
    const el = await screen.findByText('Unassigned')
    expect(el).toHaveClass('muted-text')
    expect(screen.queryByRole('group', { name: 'Fundraising Consultant' })).not.toBeInTheDocument()
  })

  // The panel renders the same read-only view for every role (role scoping is enforced by the API).
  it.each([
    ['assigned', base.fundraisingConsultant],
    ['unassigned', null],
  ])('AC5 and AC6: the %s FC section has no edit control', async (_label, fc) => {
    renderPanel({ ...base, fundraisingConsultant: fc })
    const heading = await screen.findByRole('heading', { name: 'Fundraising Consultant' })
    const section = heading.parentElement as HTMLElement
    for (const role of ['button', 'textbox', 'combobox', 'link']) {
      expect(within(section).queryAllByRole(role)).toHaveLength(0)
    }
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Close'])
  })

  it('passes the token source through to the fetch', async () => {
    const getAccessToken = vi.fn()
    fetchMock.mockResolvedValue(base)
    render(<OrganizationDetailPanel organizationId="a" onClose={vi.fn()} getAccessToken={getAccessToken} />)
    await screen.findByRole('region', { name: 'Organization details' })
    expect(fetchMock).toHaveBeenCalledWith('a', expect.objectContaining({ getAccessToken }))
  })

  it('AC7: shows Not provided in muted text for a missing phone', async () => {
    renderPanel({
      ...base,
      fundraisingConsultant: { name: 'Rosa Delgado', email: 'r.delgado@example.org', phone: null },
    })
    await screen.findByRole('group', { name: 'Fundraising Consultant' })
    expect(fcLines()).toEqual(['Name: Rosa Delgado', 'Email: r.delgado@example.org', 'Phone: Not provided'])
    expect(screen.getByText('Not provided')).toHaveClass('muted-text')
    expect(screen.getByText('r.delgado@example.org')).not.toHaveClass('muted-text')
  })

  it('AC8: shows Not provided in muted text for a missing email', async () => {
    renderPanel({
      ...base,
      fundraisingConsultant: { name: 'Samir Haddad', email: null, phone: '+44 1273 000 000' },
    })
    await screen.findByRole('group', { name: 'Fundraising Consultant' })
    expect(fcLines()).toEqual(['Name: Samir Haddad', 'Email: Not provided', 'Phone: +44 1273 000 000'])
    expect(screen.getByText('Not provided')).toHaveClass('muted-text')
    expect(screen.getByText('+44 1273 000 000')).not.toHaveClass('muted-text')
  })
})
