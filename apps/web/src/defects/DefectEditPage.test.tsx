import { render, screen, waitFor } from '@testing-library/react'
import { user } from './user'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import type { Defect, Role } from './defects-api'

const seed: Defect = {
  id: 'DEF-0141',
  title: 'Payslip PDF shows last month tax total',
  description: 'The PDF prints the October figure.',
  component: 'Web App / Payslips',
  severity: 'Major',
  priority: 'High',
  reporter: 'Amara Okafor',
  reportedAt: '11 Dec 2026',
  version: 1,
}

let stored: Defect
let role: Role
let patchBodies: Record<string, unknown>[]
let patchResponse: 'ok' | 'conflict' | 'network'

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

beforeEach(() => {
  stored = { ...seed }
  role = 'qa_tester'
  patchBodies = []
  patchResponse = 'ok'
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (url === '/defects/me') return json({ role })
      if (init?.method === 'PATCH') {
        if (patchResponse === 'network') return Promise.reject(new TypeError('network'))
        if (patchResponse === 'conflict') return json({}, 409)
        const body = JSON.parse(init.body as string)
        patchBodies.push(body)
        const { expectedVersion, ...changes } = body
        stored = { ...stored, ...changes, version: expectedVersion + 1 }
        return json(stored)
      }
      return json(stored)
    }),
  )
  window.location.hash = '#/defects/DEF-0141/edit'
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

async function openForm() {
  render(<App />)
  return screen.findByLabelText(/Title/)
}

describe('Edit defect', () => {
  it('AC1: saves a new title and the detail page shows it', async () => {
    role = 'reporter'
    const title = await openForm()
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'New title' })).toBeInTheDocument()
    expect(patchBodies).toEqual([{ expectedVersion: 1, title: 'New title' }])
    expect(screen.getByText('Changes to DEF-0141 saved')).toBeInTheDocument()
  })

  it('AC2: QA/Tester sets a severity that was not entered', async () => {
    stored = { ...seed, severity: null, priority: null }
    await openForm()
    expect(screen.getByLabelText('Severity')).toBeEnabled()
    await user.selectOptions(screen.getByLabelText('Severity'), 'Major')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Major')).toHaveClass('badge')
    expect(screen.getByText('Not set')).toHaveClass('not-set')
  })

  it('AC3: Manager/Admin changes severity and priority', async () => {
    role = 'manager_admin'
    await openForm()
    await user.selectOptions(screen.getByLabelText('Severity'), 'Minor')
    await user.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Minor')).toHaveClass('badge-info')
    expect(screen.getByText('Low')).toHaveClass('badge')
  })

  it('AC4: Reporter sees severity and priority locked and never sends them', async () => {
    role = 'reporter'
    const title = await openForm()
    expect(screen.getByLabelText('Severity')).toBeDisabled()
    expect(screen.getByLabelText('Priority')).toBeDisabled()
    expect(screen.getByText('Severity and priority are locked for your role')).toBeInTheDocument()
    await user.type(title, '!')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(patchBodies).toHaveLength(1))
    expect(patchBodies[0]).not.toHaveProperty('severity')
    expect(patchBodies[0]).not.toHaveProperty('priority')
  })

  it('shows a summary and field error for a cleared title and makes no request', async () => {
    const title = await openForm()
    await user.clear(title)
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByText('Your changes were not saved. 1 required field is empty:')).toBeInTheDocument()
    expect(screen.getByText('Title is required. Enter a value.')).toBeInTheDocument()
    expect(patchBodies).toHaveLength(0)
    expect(screen.getByLabelText(/Description/)).toHaveValue(seed.description)
  })

  it('keeps the typed title when the network fails', async () => {
    patchResponse = 'network'
    const title = await openForm()
    await user.type(title, ' extra')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Your changes were not saved')).toBeInTheDocument()
    expect(title).toHaveValue(`${seed.title} extra`)
  })

  it('shows the same alert on a 409', async () => {
    patchResponse = 'conflict'
    const title = await openForm()
    await user.type(title, ' extra')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Your changes were not saved')).toBeInTheDocument()
    expect(title).toHaveValue(`${seed.title} extra`)
  })

  it('shows skeletons while loading', () => {
    const { container } = render(<App />)
    expect(container.querySelectorAll('.skeleton')).toHaveLength(4)
  })
})
