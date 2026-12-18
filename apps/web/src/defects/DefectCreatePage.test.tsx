import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DefectCreatePage from './DefectCreatePage'
import { DefectValidationError } from './defect-api'
import type { Defect, DefectOptions, NewDefectInput } from './defect.types'

const options: DefectOptions = { projects: [{ name: 'P', components: ['C', 'D'] }] }
const stored: Defect = {
  id: 'new-id',
  title: 'T',
  description: 'D',
  project: 'P',
  component: 'C',
  severity: null,
  priority: null,
  attachments: [],
}

// Plain functions with call logs instead of vi.fn: vitest's call tracking leaves rejected promises unhandled.
let createImpl: (input: NewDefectInput) => Promise<Defect> = async () => stored
let optionsImpl: () => Promise<DefectOptions> = async () => options
const created: NewDefectInput[] = []

vi.mock('./defect-api', async () => {
  const actual = await vi.importActual<typeof import('./defect-api')>('./defect-api')
  return {
    ...actual,
    createDefect: (input: NewDefectInput) => {
      created.push(input)
      return createImpl(input)
    },
    fetchOptions: () => optionsImpl(),
  }
})

const navigate = vi.fn()

beforeEach(() => {
  created.length = 0
  navigate.mockReset()
  createImpl = async () => stored
  optionsImpl = async () => options
})

async function renderPage() {
  render(<DefectCreatePage navigate={navigate} />)
  await screen.findByLabelText(/^Project \/ component/)
  return user
}

// The project has no user-event library; these cover the three interactions the form needs.
const user = {
  type: async (el: HTMLElement, value: string) => void fireEvent.change(el, { target: { value } }),
  // Picks the option by its visible text.
  selectOptions: async (el: HTMLElement, text: string) => {
    const option = within(el).getByRole('option', { name: text }) as HTMLOptionElement
    fireEvent.change(el, { target: { value: option.value } })
  },
  click: async (el: HTMLElement) => void fireEvent.click(el),
}

const optionTexts = (label: string) =>
  within(screen.getByLabelText(label)).getAllByRole('option').map((o) => o.textContent)

describe('DefectCreatePage', () => {
  it('offers the severity and priority options (AC4, AC7)', async () => {
    await renderPage()
    expect(optionTexts('Severity')).toEqual(['Not set', 'Critical', 'Major', 'Minor', 'Trivial'])
    expect(optionTexts('Priority')).toEqual(['Not set', 'High', 'Medium', 'Low'])
  })

  it('has one heading and the required marks', async () => {
    await renderPage()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Report a defect' })).toBeInTheDocument()
    expect(screen.getAllByText('(required)')).toHaveLength(3)
  })

  it('does not create a defect and flags every empty required field (AC2, AC10, AC11)', async () => {
    const user = await renderPage()
    await user.type(screen.getByLabelText(/^Title/), 'Only a title')
    await user.click(screen.getByRole('button', { name: 'Create defect' }))

    expect(created).toEqual([])
    expect(screen.getByText('Description is required. Enter a value.')).toBeVisible()
    expect(screen.getByText('Project / component is required. Choose one.')).toBeVisible()
    expect(screen.queryByText(/^Title is required/)).not.toBeInTheDocument()

    const summary = screen.getByRole('alert')
    expect(within(summary).getByText('The defect was not created. 2 required fields are empty:')).toBeVisible()
    expect(within(summary).getByText('Description is empty')).toBeVisible()
    expect(within(summary).getByText('Project / component is empty')).toBeVisible()
    expect(within(summary).queryByText('Title is empty')).not.toBeInTheDocument()
    expect(summary).toHaveFocus()
    expect(screen.getByLabelText(/^Description/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('clears a message once the field has a value and focuses a field from the summary', async () => {
    const user = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Create defect' }))
    await user.click(within(screen.getByRole('alert')).getByRole('link', { name: 'Title is empty' }))
    expect(screen.getByLabelText(/^Title/)).toHaveFocus()
    await user.type(screen.getByLabelText(/^Title/), 'x')
    expect(screen.queryByText(/^Title is required/)).not.toBeInTheDocument()
  })

  it('creates the defect with severity and priority left unset and opens it (AC1, AC3, AC8)', async () => {
    const user = await renderPage()
    await user.type(screen.getByLabelText(/^Title/), 'T')
    await user.type(screen.getByLabelText(/^Description/), 'D')
    await user.selectOptions(screen.getByLabelText(/^Project \/ component/), 'C')
    await user.click(screen.getByRole('button', { name: 'Create defect' }))

    expect(created).toEqual([
      { title: 'T', description: 'D', project: 'P', component: 'C', severity: null, priority: null },
    ])
    expect(navigate).toHaveBeenCalledWith('/defects/new-id')
  })

  it('sends the chosen severity and priority (AC6, AC9)', async () => {
    const user = await renderPage()
    await user.type(screen.getByLabelText(/^Title/), 'T')
    await user.type(screen.getByLabelText(/^Description/), 'D')
    await user.selectOptions(screen.getByLabelText(/^Project \/ component/), 'D')
    await user.selectOptions(screen.getByLabelText('Severity'), 'Major')
    await user.selectOptions(screen.getByLabelText('Priority'), 'High')
    await user.click(screen.getByRole('button', { name: 'Create defect' }))
    expect(created[0]).toMatchObject({ component: 'D', severity: 'Major', priority: 'High' })
  })

  it('shows the server field errors when the API rejects the form (AC2)', async () => {
    createImpl = async () => {
      throw new DefectValidationError({ title: 'Title is required.' })
    }
    const user = await renderPage()
    await user.type(screen.getByLabelText(/^Title/), 'T')
    await user.type(screen.getByLabelText(/^Description/), 'D')
    await user.selectOptions(screen.getByLabelText(/^Project \/ component/), 'C')
    await user.click(screen.getByRole('button', { name: 'Create defect' }))
    expect(await screen.findByText('Title is required. Enter a value.')).toBeVisible()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('keeps the input when saving fails', async () => {
    createImpl = async () => {
      throw new Error('boom')
    }
    const user = await renderPage()
    await user.type(screen.getByLabelText(/^Title/), 'Typed title')
    await user.type(screen.getByLabelText(/^Description/), 'D')
    await user.selectOptions(screen.getByLabelText(/^Project \/ component/), 'C')
    await user.click(screen.getByRole('button', { name: 'Create defect' }))
    expect(await screen.findByText('The defect was not saved')).toBeVisible()
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Typed title')
    expect(navigate).not.toHaveBeenCalled()
  })

  it('shows an empty state when there are no projects', async () => {
    optionsImpl = async () => ({ projects: [] })
    render(<DefectCreatePage navigate={navigate} />)
    expect(await screen.findByText(/No projects or components exist yet/)).toBeVisible()
  })

  it('shows an error with Try again when the options cannot load', async () => {
    optionsImpl = async () => {
      throw new Error('down')
    }
    render(<DefectCreatePage navigate={navigate} />)
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeVisible()
  })
})
