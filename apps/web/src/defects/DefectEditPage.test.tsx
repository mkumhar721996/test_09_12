import { render, screen, waitFor, within } from '@testing-library/react'
import { user } from './test-user'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

type Json = Record<string, unknown>

const baseDefect = {
  id: 'DEF-0141',
  title: "Payslip PDF shows last month's tax total",
  description: 'The PDF prints the October figure.',
  component: 'Web App / Payslips',
  project: 'Payroll',
  attachments: [],
  severity: 'Major',
  priority: 'High',
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-11',
  version: 1,
  status: 'New',
}

function mockApi(role: string, opts: { patch?: (body: Json) => Response | Promise<Response>; defect?: Json } = {}) {
  let stored: Json = { ...baseDefect, ...opts.defect }
  const patches: Json[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/defects/session')) return Response.json({ role })
    if (init?.method === 'PATCH') {
      const body = JSON.parse(init.body as string) as Json
      patches.push(body)
      if (opts.patch) return opts.patch(body)
      const { expectedVersion, ...changes } = body
      stored = { ...stored, ...changes, version: (expectedVersion as number) + 1 }
      return Response.json(stored)
    }
    return Response.json(stored)
  })
  vi.stubGlobal('fetch', fetchMock)
  return { patches, fetchMock }
}

beforeEach(() => {
  window.history.replaceState(null, '', '/defects/DEF-0141/edit')
})
afterEach(() => vi.unstubAllGlobals())

describe('DefectEditPage', () => {
  it('shows skeletons while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const { container } = render(<App />)
    expect(container.querySelectorAll('.skeleton')).toHaveLength(4)
  })

  it('AC1: saves a new title and the detail page shows it', async () => {
    const { patches } = mockApi('reporter')
    render(<App />)
    const title = await screen.findByLabelText(/Title/)
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('heading', { level: 1, name: /New title/ })).toBeInTheDocument()
    expect(patches).toEqual([{ expectedVersion: 1, title: 'New title' }])
    expect(screen.getByText('Changes to DEF-0141 saved')).toBeInTheDocument()
  })

  it('AC2: a QA/Tester sets a severity that was not entered', async () => {
    mockApi('qa_tester', { defect: { severity: null, priority: null } })
    render(<App />)
    const severity = await screen.findByLabelText('Severity')
    expect(severity).toBeEnabled()
    await user.selectOptions(severity, 'Major')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Changes to DEF-0141 saved')
    const facts = await screen.findByText('Severity')
    expect(within(facts.closest('div')!).getByText('Major')).toBeInTheDocument()
    expect(screen.getByText('Not set')).toBeInTheDocument()
  })

  it('AC3: a Manager/Admin changes severity and priority', async () => {
    const { patches } = mockApi('manager_admin')
    render(<App />)
    await user.selectOptions(await screen.findByLabelText('Severity'), 'Minor')
    await user.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Changes to DEF-0141 saved')
    expect(await screen.findByText('Minor')).toBeInTheDocument()
    expect(await screen.findByText('Low')).toBeInTheDocument()
    expect(patches).toEqual([{ expectedVersion: 1, severity: 'Minor', priority: 'Low' }])
  })

  it('AC4: a Reporter sees severity and priority locked and never sends them', async () => {
    const { patches } = mockApi('reporter')
    render(<App />)
    const severity = await screen.findByLabelText('Severity')
    expect(severity).toBeDisabled()
    expect(screen.getByLabelText('Priority')).toBeDisabled()
    expect(screen.getByText('Severity and priority are locked for your role')).toBeInTheDocument()
    const title = screen.getByLabelText(/Title/)
    await user.type(title, '!')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Changes to DEF-0141 saved')
    expect(patches).toHaveLength(1)
    expect(patches[0]).not.toHaveProperty('severity')
    expect(patches[0]).not.toHaveProperty('priority')
  })

  it('shows a summary and field error for a cleared title and sends nothing', async () => {
    const { patches } = mockApi('qa_tester')
    render(<App />)
    const title = await screen.findByLabelText(/Title/)
    await user.clear(title)
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByText(/1 required field is empty/)).toBeInTheDocument()
    expect(screen.getByText('Title is required. Enter a value.')).toBeInTheDocument()
    expect(patches).toHaveLength(0)
    expect(screen.getByLabelText(/Description/)).toHaveValue(baseDefect.description)
  })

  it('keeps the typed title when the network fails', async () => {
    const fetchMock = mockApi('qa_tester').fetchMock
    render(<App />)
    const title = await screen.findByLabelText(/Title/)
    await user.clear(title)
    await user.type(title, 'Typed')
    fetchMock.mockRejectedValueOnce(new TypeError('offline'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Your changes were not saved')).toBeInTheDocument()
    expect(screen.getByLabelText(/Title/)).toHaveValue('Typed')
  })

  it('shows the not-saved alert on a 409 and keeps the typed title', async () => {
    mockApi('qa_tester', { patch: () => Response.json({ message: 'conflict' }, { status: 409 }) })
    render(<App />)
    const title = await screen.findByLabelText(/Title/)
    await user.clear(title)
    await user.type(title, 'Typed')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Your changes were not saved')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/Title/)).toHaveValue('Typed'))
  })
})
