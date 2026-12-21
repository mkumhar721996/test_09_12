import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DefectDetailPage from './DefectDetailPage'
import { ApiError, getConflictLatest, getDefect, getSession, updateDefect } from './defects-api'
import type { Defect, Role } from './defects-api'
import { listAttachments, uploadAttachments } from '../attachments/attachmentsApi'
import { user } from './test-user'

vi.mock('./defects-api', async () => {
  const actual = await vi.importActual<typeof import('./defects-api')>('./defects-api')
  return {
    ...actual,
    getSession: vi.fn(),
    getDefect: vi.fn(),
    getConflictLatest: vi.fn(),
    updateDefect: vi.fn(),
  }
})
vi.mock('../attachments/attachmentsApi', () => ({
  listAttachments: vi.fn(),
  uploadAttachments: vi.fn(),
  removeAttachment: vi.fn(),
}))

const MB = 1_048_576
const defect: Defect = {
  id: 'DEF-1',
  title: 'Checkout total ignores discount code',
  description: 'Apply SAVE10, remove it, apply it again.',
  component: 'Checkout',
  severity: 'Major',
  priority: 'High',
  project: 'Storefront',
  attachments: [],
  reporter: 'Manoj Kumhar',
  reportedAt: '2026-12-03',
  version: 7,
}
const attachment = (fileName: string, contentType: string, sizeBytes = 2048) => ({
  id: fileName,
  fileName,
  contentType,
  sizeBytes,
  uploadedBy: 'Maya Okafor',
  createdAt: '2026-12-03T10:00:00.000Z',
})
const listOf = (...items: ReturnType<typeof attachment>[]) => ({
  items,
  usedBytes: items.reduce((s, i) => s + i.sizeBytes, 0),
  limitBytes: 50 * MB,
})

function setup(role: Role = 'qa_tester', loaded: Defect = defect) {
  vi.mocked(getSession).mockResolvedValue({ role })
  vi.mocked(getDefect).mockResolvedValue(loaded)
  vi.mocked(listAttachments).mockResolvedValue(listOf(attachment('checkout-total-bug.png', 'image/png')))
}

const edit = async () => {
  await user.click(await screen.findByRole('button', { name: 'Edit defect' }))
  return screen.getByLabelText('Title') as HTMLInputElement
}

beforeEach(() => {
  vi.resetAllMocks()
  window.history.replaceState(null, '', '/defects/DEF-1')
})
afterEach(cleanup)

describe('DefectDetailPage', () => {
  it('AC1: shows title, description, component, severity, priority and attachments on one page', async () => {
    setup()
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Checkout total ignores discount code')
    expect(screen.getByText('Apply SAVE10, remove it, apply it again.')).toBeInTheDocument()
    expect(screen.getByText('Checkout')).toBeInTheDocument()
    expect(screen.getByText('Major')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('Manoj Kumhar')).toBeInTheDocument()
    expect(await screen.findByText('checkout-total-bug.png')).toBeInTheDocument()
  })

  it('shows Not set for empty severity, priority and component', async () => {
    setup('qa_tester', { ...defect, severity: null, priority: null, component: null })
    render(<DefectDetailPage id="DEF-1" />)
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByText('Not set')).toHaveLength(3)
  })

  it('shows a loading skeleton, then the error state with Try again', async () => {
    vi.mocked(getSession).mockResolvedValue({ role: 'qa_tester' })
    vi.mocked(getDefect).mockRejectedValueOnce(new ApiError(500)).mockResolvedValue(defect)
    vi.mocked(listAttachments).mockResolvedValue(listOf())
    const { container } = render(<DefectDetailPage id="DEF-1" />)
    expect(container.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Checkout total')
  })

  it('shows not found for an unknown defect', async () => {
    vi.mocked(getSession).mockResolvedValue({ role: 'qa_tester' })
    vi.mocked(getDefect).mockRejectedValue(new ApiError(404))
    render(<DefectDetailPage id="DEF-9" />)
    expect(await screen.findByText('Defect not found')).toBeInTheDocument()
  })

  it('AC2: saves a new title, description and component and shows them', async () => {
    setup('developer')
    vi.mocked(updateDefect).mockResolvedValue({
      ...defect,
      title: 'New',
      description: 'Body',
      component: 'Payments',
      version: 8,
    })
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'New' } })
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Body' } })
    fireEvent.change(screen.getByLabelText('Component'), { target: { value: 'Payments' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('heading', { level: 1, name: /New/ })).toBeInTheDocument()
    expect(updateDefect).toHaveBeenCalledWith('DEF-1', 7, { title: 'New', description: 'Body', component: 'Payments' })
    expect(screen.getByText('Payments')).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
    expect(screen.queryByLabelText('Title')).toBeNull()
    expect(screen.getByText('Changes saved')).toBeInTheDocument()
  })

  it.each<Role>(['qa_tester', 'manager_admin'])('AC3, AC4: %s changes severity and priority', async (role) => {
    setup(role)
    vi.mocked(updateDefect).mockResolvedValue({ ...defect, severity: 'Minor', priority: 'Low', version: 8 })
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    await user.selectOptions(screen.getByLabelText('Severity'), 'Minor')
    await user.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByRole('button', { name: 'Edit defect' })
    expect(screen.getByText('Minor')).toBeInTheDocument()
    expect(screen.getByText('Low')).toBeInTheDocument()
    expect(updateDefect).toHaveBeenCalledWith('DEF-1', 7, { severity: 'Minor', priority: 'Low' })
  })

  it.each<Role>(['reporter', 'developer'])('AC5: %s cannot change severity or priority', async (role) => {
    setup(role)
    render(<DefectDetailPage id="DEF-1" />)
    expect(await screen.findAllByText(/You can view it but not change it/)).toHaveLength(2)
    await edit()
    for (const label of ['Severity', 'Priority']) {
      const select = screen.getByLabelText(label)
      expect(select).toBeDisabled()
      const hint = document.getElementById(select.getAttribute('aria-describedby') as string)
      expect(hint).toHaveTextContent('Only Testers, Project Managers and Admins can change this.')
    }
  })

  it('does not send severity or priority for a role that may not rate', async () => {
    setup('developer')
    vi.mocked(updateDefect).mockResolvedValue({ ...defect, title: 'T', version: 8 })
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'T' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(updateDefect).toHaveBeenCalledWith('DEF-1', 7, { title: 'T' }))
  })

  it('lists empty required fields, focuses the summary and does not save', async () => {
    setup()
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    await user.clear(screen.getByLabelText('Title'))
    await user.clear(screen.getByLabelText('Component'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('2 required fields are empty')
    expect(within(alert).getByText('Title is empty')).toBeInTheDocument()
    expect(within(alert).getByText('Component is empty')).toBeInTheDocument()
    expect(updateDefect).not.toHaveBeenCalled()
  })

  it('Cancel returns to the view without saving', async () => {
    setup()
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Draft' } })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Checkout total ignores discount code')
    expect(updateDefect).not.toHaveBeenCalled()
  })

  it('opens already in edit mode for the /edit alias', async () => {
    setup()
    render(<DefectDetailPage id="DEF-1" initialMode="edit" />)
    expect(await screen.findByLabelText('Title')).toHaveValue('Checkout total ignores discount code')
  })

  describe('AC6, AC10: a save conflict', () => {
    const latest: Defect = { ...defect, title: 'Latest title', severity: 'Critical', version: 8 }

    async function conflict() {
      setup()
      vi.mocked(updateDefect).mockRejectedValue(new ApiError(409))
      vi.mocked(getConflictLatest).mockResolvedValue(latest)
      render(<DefectDetailPage id="DEF-1" />)
      await edit()
      fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My title' } })
      await user.selectOptions(screen.getByLabelText('Severity'), 'Minor')
      await user.click(screen.getByRole('button', { name: 'Save changes' }))
      return screen.findByRole('alert')
    }

    it('shows a conflict notice, compares both versions and keeps the typed value', async () => {
      const alert = await conflict()
      expect(alert).toHaveTextContent('Someone saved changes to this defect while you were editing')
      expect(alert).toHaveTextContent('Your changes were not saved, so nothing was overwritten.')
      expect(alert).toHaveFocus()
      const table = within(alert).getByRole('table')
      expect(within(table).getByText('Your edit')).toBeInTheDocument()
      expect(within(table).getByText('Latest saved (v8)')).toBeInTheDocument()
      expect(within(table).getByText('My title')).toBeInTheDocument()
      expect(within(table).getByText('Latest title')).toBeInTheDocument()
      expect(within(table).getByText('Minor')).toBeInTheDocument()
      expect(within(table).getByText('Critical')).toBeInTheDocument()
      expect(screen.getByLabelText('Title')).toHaveValue('My title')
    })

    it('Keep editing focuses Title and keeps the draft', async () => {
      await conflict()
      await user.click(screen.getByRole('button', { name: 'Keep editing' }))
      expect(screen.getByLabelText('Title')).toHaveFocus()
      expect(screen.getByLabelText('Title')).toHaveValue('My title')
    })

    it('Reload latest version shows the latest saved values in view mode', async () => {
      await conflict()
      vi.mocked(getDefect).mockResolvedValue(latest)
      await user.click(screen.getByRole('button', { name: 'Reload latest version' }))
      expect(await screen.findByRole('heading', { level: 1, name: /Latest title/ })).toBeInTheDocument()
      expect(screen.queryByLabelText('Title')).toBeNull()
      expect(screen.getByText('Showing the latest saved version. Re-apply your edit if you still need it.')).toBeInTheDocument()
      expect(screen.getByText('Critical')).toBeInTheDocument()
    })
  })

  it.each([
    [new ApiError(403), 'The server rejected these changes'],
    [new TypeError('offline'), 'We could not reach the server'],
  ])('keeps the draft and explains a failed save (%#)', async (error, message) => {
    setup()
    vi.mocked(updateDefect).mockRejectedValue(error)
    render(<DefectDetailPage id="DEF-1" />)
    await edit()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Mine' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Title')).toHaveValue('Mine')
  })

  it('AC7: a 10 MB PDF attached from the page is listed', async () => {
    setup()
    const pdf = attachment('release-checklist.pdf', 'application/pdf', 10 * MB)
    vi.mocked(listAttachments)
      .mockResolvedValueOnce(listOf())
      .mockResolvedValue(listOf(pdf))
    vi.mocked(uploadAttachments).mockResolvedValue({ attached: [pdf], rejected: [] })
    const { container } = render(<DefectDetailPage id="DEF-1" />)
    await screen.findByText('No attachments')
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['x'], 'release-checklist.pdf')] },
    })
    expect(await screen.findByRole('button', { name: 'Remove release-checklist.pdf' })).toBeInTheDocument()
  })

  it.each([
    ['AC8', 'big.png', 'It is 14 MB and the limit is 10 MB per file.'],
    ['AC9', 'installer.exe', 'Only images and documents can be attached. Convert it to a PDF or an image, then try again.'],
  ])('%s: %s is reported as not attached', async (_ac, fileName, message) => {
    setup()
    vi.mocked(listAttachments).mockResolvedValue(listOf())
    vi.mocked(uploadAttachments).mockResolvedValue({
      attached: [],
      rejected: [{ fileName, sizeBytes: 14 * MB, reason: fileName.endsWith('png') ? 'size' : 'type', message }],
    })
    const { container } = render(<DefectDetailPage id="DEF-1" />)
    await screen.findByText('No attachments')
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['x'], fileName)] },
    })
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(`${fileName}`)
    expect(alert).toHaveTextContent(message)
  })
})
