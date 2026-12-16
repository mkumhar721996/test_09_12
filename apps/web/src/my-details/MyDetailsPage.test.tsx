import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MyDetailsPage from './MyDetailsPage'
import { NotFoundError } from './employeeApi'
import type { EmployeeSelfView } from './types'

const api = vi.hoisted(() => ({ getMyEmployee: vi.fn(), updateMyContact: vi.fn() }))
vi.mock('./employeeApi', async (orig) => ({
  ...(await orig<typeof import('./employeeApi')>()),
  ...api,
}))

const amara: EmployeeSelfView = {
  id: 'emp-1',
  name: 'Amara Okafor',
  initials: 'AO',
  employeeId: 'EMP-0412',
  jobTitle: 'Senior accountant',
  employmentType: 'Full-time, permanent',
  department: 'Finance',
  manager: 'Daniel Reyes',
  startDate: '3 Mar 2021',
  location: 'Lagos office',
  contact: {
    workEmail: 'amara.okafor@example.com',
    phone: '+234 802 555 0147',
    personalEmail: 'amara.o@example.org',
    address: '14 Adeola Odeku Street',
  },
}

afterEach(cleanup)

beforeEach(() => {
  api.getMyEmployee.mockReset().mockResolvedValue(amara)
  api.updateMyContact.mockReset()
})

describe('MyDetailsPage', () => {
  it('shows profile, job title and employment type (AC1-3)', async () => {
    render(<MyDetailsPage />)
    expect(await screen.findByRole('heading', { name: 'Amara Okafor' })).toBeInTheDocument()
    expect(screen.getByText('EMP-0412')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Employment details' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Contact details' })).toBeInTheDocument()
    expect(screen.getByText('Job title').nextElementSibling).toHaveTextContent('Senior accountant')
    expect(screen.getByText('Employment type').nextElementSibling).toHaveTextContent(
      'Full-time, permanent',
    )
  })

  it('shows no pay, bank or tax data and only the contact edit control (AC4, AC7)', async () => {
    render(<MyDetailsPage />)
    await screen.findByRole('heading', { name: 'Amara Okafor' })
    expect(document.body).not.toHaveTextContent(/salary|bank id|tax id/i)
    expect(screen.getAllByRole('button', { name: /edit/i })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Edit contact details' }))
    expect(screen.queryByLabelText(/job title|employment type|salary|bank|tax/i)).toBeNull()
    expect(screen.getAllByRole('textbox')).toHaveLength(3)
  })

  it('saves changed contact details and confirms (AC6)', async () => {
    api.updateMyContact.mockImplementation(async (c) => ({
      ...amara,
      contact: { ...amara.contact, ...c },
    }))
    render(<MyDetailsPage />)
    await screen.findByRole('heading', { name: 'Amara Okafor' })
    fireEvent.click(screen.getByRole('button', { name: 'Edit contact details' }))
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+234 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Contact details saved')).toBeInTheDocument()
    expect(api.updateMyContact).toHaveBeenCalledWith({
      phone: '+234 1',
      personalEmail: 'amara.o@example.org',
      address: '14 Adeola Odeku Street',
    })
    expect(screen.getByText('Phone').nextElementSibling).toHaveTextContent('+234 1')
  })

  it('flags an invalid personal email and does not save (AC6)', async () => {
    render(<MyDetailsPage />)
    await screen.findByRole('heading', { name: 'Amara Okafor' })
    fireEvent.click(screen.getByRole('button', { name: 'Edit contact details' }))
    fireEvent.change(screen.getByLabelText('Personal email'), { target: { value: 'amara.o@example' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    const email = screen.getByLabelText('Personal email')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveFocus()
    expect(screen.getByText(/Enter an email address like name@example.org/)).toBeInTheDocument()
    expect(api.updateMyContact).not.toHaveBeenCalled()
  })

  it('shows a loading skeleton, then an error with a retry', async () => {
    api.getMyEmployee.mockRejectedValueOnce(new Error('down'))
    const { container } = render(<MyDetailsPage />)
    expect(container.querySelector('.skeleton')).not.toBeNull()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load your details.")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Amara Okafor' })).toBeInTheDocument()
    expect(api.getMyEmployee).toHaveBeenCalledTimes(2)
  })

  it('shows the not-found state when the record is not the caller own (AC5)', async () => {
    api.getMyEmployee.mockRejectedValue(new NotFoundError())
    render(<MyDetailsPage />)
    expect(await screen.findByRole('heading', { name: 'Record not found' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go to my details' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Amara Okafor')).toBeNull())
  })
})
