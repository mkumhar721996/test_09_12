import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProjectsPage } from './ProjectsPage'
import type { CatalogProject } from './catalogApi'

const norm = (s: string) => s.trim().toLowerCase()

/** A fake of the catalog API, enforcing the same rules as the server. */
function fakeApi(initial: CatalogProject[], role: 'manager' | 'reporter' = 'manager') {
  const projects = structuredClone(initial)
  let next = 1
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
  const requests: { method: string; path: string }[] = []

  const handler = vi.fn(async (url: string, init?: RequestInit) => {
    const path = url.replace(/^\/api/, '')
    const method = init?.method ?? 'GET'
    requests.push({ method, path })
    const body = init?.body ? JSON.parse(String(init.body)) : {}
    if (method === 'GET') return json(200, projects)
    if (role !== 'manager') return json(403, {})

    const find = (id: string) => projects.find((p) => p.id === id)
    const findComp = (id: string) => {
      for (const p of projects) {
        const c = p.components.find((x) => x.id === id)
        if (c) return { p, c }
      }
    }
    let m: RegExpMatchArray | null
    if (method === 'POST' && path === '/projects') {
      if (projects.some((p) => norm(p.name) === norm(body.name)))
        return json(409, { errors: { name: `A project named “${body.name.trim()}” already exists. Choose a different name.` } })
      projects.push({ id: `p${next++}`, name: body.name.trim(), archived: false, components: [] })
    } else if (method === 'PATCH' && (m = path.match(/^\/projects\/(.+)$/))) {
      find(m[1])!.name = body.name.trim()
    } else if (method === 'POST' && (m = path.match(/^\/projects\/(.+)\/(archive|restore)$/))) {
      find(m[1])!.archived = m[2] === 'archive'
    } else if (method === 'POST' && path === '/components') {
      const p = find(body.projectId)
      if (!p) return json(400, { errors: { projectId: 'Choose a project. A component belongs to exactly one project.' } })
      if (p.components.some((c) => norm(c.name) === norm(body.name)))
        return json(409, { errors: { name: `${p.name} already has a component named “${body.name.trim()}”. Use a different name, or put it in another project.` } })
      p.components.push({ id: `c${next++}`, projectId: p.id, name: body.name.trim(), archived: false })
    } else if (method === 'PATCH' && (m = path.match(/^\/components\/(.+)$/))) {
      const { p, c } = findComp(m[1])!
      const target = find(body.projectId)!
      if (target.components.some((x) => x.id !== c.id && norm(x.name) === norm(body.name)))
        return json(409, { errors: { name: `${target.name} already has a component named “${body.name.trim()}”. Use a different name, or put it in another project.` } })
      p.components.splice(p.components.indexOf(c), 1)
      target.components.push({ ...c, name: body.name.trim(), projectId: target.id })
    } else if (method === 'POST' && (m = path.match(/^\/components\/(.+)\/(archive|restore)$/))) {
      findComp(m[1])!.c.archived = m[2] === 'archive'
    }
    return json(200, {})
  })
  vi.stubGlobal('fetch', handler)
  return { projects, requests }
}

const comp = (id: string, projectId: string, name: string, archived = false) => ({ id, projectId, name, archived })
const seed = (): CatalogProject[] => [
  { id: 'a', name: 'Web App', archived: false, components: [comp('c1', 'a', 'Login')] },
  { id: 'b', name: 'Payroll Worker', archived: false, components: [] },
  {
    id: 'z',
    name: 'Timesheets',
    archived: true,
    components: [comp('c9', 'z', 'Kiosk import', true)],
  },
]

const card = (name: string) => within(screen.getByRole('region', { name }))
const writes = (requests: { method: string }[]) => requests.filter((r) => r.method !== 'GET')

async function openDialog(button: HTMLElement) {
  fireEvent.click(button)
  return screen.findByRole('dialog')
}
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = (name: string) => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))

afterEach(() => vi.unstubAllGlobals())

describe('ProjectsPage states', () => {
  it('renders skeleton cards with aria-busy while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const { container } = render(<ProjectsPage />)
    expect(container.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Projects and components' })).toBeInTheDocument()
  })

  it('renders the empty state with an Add project button', async () => {
    fakeApi([])
    render(<ProjectsPage />)
    expect(await screen.findByRole('heading', { name: 'No projects yet' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Add project' }).length).toBeGreaterThan(0)
  })

  it('renders an error alert and reloads on Try again', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('down'))
    vi.stubGlobal('fetch', fetchMock)
    render(<ProjectsPage />)
    expect(await screen.findByText('We could not load projects and components')).toBeInTheDocument()
    fetchMock.mockResolvedValue(new Response(JSON.stringify(seed()), { status: 200 }))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })
})

describe('ProjectsPage', () => {
  it('AC16 offers no delete action', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    expect(screen.queryByRole('button', { name: /delete/i })).toBeNull()
  })

  it('AC14 lists archived items only with Show archived on', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    expect(screen.queryByRole('heading', { name: 'Timesheets' })).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }))
    expect(screen.getByRole('heading', { name: 'Timesheets' })).toBeInTheDocument()
    expect(card('Timesheets').getByText('Kiosk import')).toBeInTheDocument()
    expect(card('Timesheets').getByRole('button', { name: 'Restore project Timesheets' })).toBeInTheDocument()
  })

  it('AC1 adds a project and lists it', async () => {
    fakeApi([])
    render(<ProjectsPage />)
    await openDialog(await screen.findByRole('button', { name: 'Add project', hidden: false }))
    type(/Project name/, '  Payments ')
    submit('Add project')
    expect(await screen.findByRole('heading', { name: 'Payments' })).toBeInTheDocument()
    expect(screen.getByText('Project “Payments” added')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('AC8 refuses an empty project name without a request', async () => {
    const api = fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add project' }))
    type(/Project name/, '   ')
    submit('Add project')
    expect(screen.getByText('Project name is required. Enter a name.')).toBeInTheDocument()
    expect(screen.getByLabelText(/Project name/)).toHaveFocus()
    expect(writes(api.requests)).toHaveLength(0)
  })

  it('AC17 shows the duplicate project message', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add project' }))
    type(/Project name/, 'web app ')
    submit('Add project')
    expect(
      await screen.findByText('A project named “web app” already exists. Choose a different name.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('AC18 adds a project with a different name', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add project' }))
    type(/Project name/, 'Billing')
    submit('Add project')
    expect(await screen.findByRole('heading', { name: 'Billing' })).toBeInTheDocument()
  })

  it('AC3 renames a project', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Rename project Web App' }))
    type(/Project name/, 'Storefront')
    submit('Save changes')
    expect(await screen.findByRole('heading', { name: 'Storefront' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Web App' })).toBeNull()
  })

  it('AC2 adds a component to a project card', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Payroll Worker' })
    expect(card('Payroll Worker').getByText(/No components yet/)).toBeInTheDocument()
    await openDialog(screen.getByRole('button', { name: 'Add component to Payroll Worker' }))
    expect(screen.getByLabelText(/^Project/)).toHaveValue('b')
    type(/Component name/, 'Payroll runs')
    submit('Add component')
    expect(await card('Payroll Worker').findByText('Payroll runs')).toBeInTheDocument()
  })

  it('AC6 refuses a component without a project and sends no request', async () => {
    const api = fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add component' }))
    type(/Component name/, 'Login')
    submit('Add component')
    expect(screen.getByText('Choose a project. A component belongs to exactly one project.')).toBeInTheDocument()
    expect(writes(api.requests)).toHaveLength(0)
  })

  it('AC9 refuses an empty component name', async () => {
    const api = fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add component to Web App' }))
    submit('Add component')
    expect(screen.getByText('Component name is required. Enter a name.')).toBeInTheDocument()
    expect(writes(api.requests)).toHaveLength(0)
  })

  it('AC10 shows the duplicate component message for the same project', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add component to Web App' }))
    type(/Component name/, ' login ')
    submit('Add component')
    expect(
      await screen.findByText(
        'Web App already has a component named “login”. Use a different name, or put it in another project.',
      ),
    ).toBeInTheDocument()
  })

  it('AC11 adds the same component name to a different project', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add component to Payroll Worker' }))
    type(/Component name/, 'Login')
    submit('Add component')
    expect(await card('Payroll Worker').findByText('Login')).toBeInTheDocument()
    expect(card('Web App').getByText('Login')).toBeInTheDocument()
  })

  it('AC4 renames a component', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Edit component Login in Web App' }))
    type(/Component name/, 'Sign in')
    submit('Save changes')
    expect(await card('Web App').findByText('Sign in')).toBeInTheDocument()
    expect(card('Web App').queryByText('Login')).toBeNull()
  })

  it('AC12 and AC13 move a component to another project', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Edit component Login in Web App' }))
    fireEvent.change(screen.getByLabelText(/^Project/), { target: { value: 'b' } })
    submit('Save changes')
    expect(await card('Payroll Worker').findByText('Login')).toBeInTheDocument()
    expect(card('Web App').queryByText('Login')).toBeNull()
    expect(card('Web App').getByText(/No components yet/)).toBeInTheDocument()
  })

  it('archives a project after confirming and restores it', async () => {
    fakeApi(seed())
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    fireEvent.click(screen.getByRole('button', { name: 'Archive project Web App' }))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Archive project' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Web App' })).toBeNull())
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Restore project Web App' }))
    await waitFor(() => expect(screen.getByText('Project “Web App” restored')).toBeInTheDocument())
  })

  it('AC5 answers a refused change with a not-saved alert and keeps the list', async () => {
    fakeApi(seed(), 'reporter')
    render(<ProjectsPage />)
    await screen.findByRole('heading', { name: 'Web App' })
    await openDialog(screen.getByRole('button', { name: 'Add project' }))
    type(/Project name/, 'Payments')
    submit('Add project')
    expect(await screen.findByText('Your change was not saved')).toBeInTheDocument()
    expect(screen.getByText('You are signed in as a Reporter')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Payments' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument()
  })
})
