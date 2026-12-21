import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { user } from './test-user'
import LogDefectPage from './LogDefectPage'

const options = {
  reporter: 'Priya Kowalski',
  projects: [
    { id: 'co', name: 'Checkout web', member: true, components: ['Cart', 'Payment form', 'Order summary'] },
    { id: 'mo', name: 'Mobile app', member: true, components: ['Login', 'Push notifications'] },
    { id: 'wh', name: 'Warehouse portal', member: true, components: [] },
    { id: 'pay', name: 'Payments gateway', member: false, components: [] },
  ],
}

type Post = (body: FormData) => Response | Promise<Response>

function mockApi(post: Post = () => Response.json({ id: 'u1', displayId: 'DEF-1071' }, { status: 201 })) {
  const posts: FormData[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      posts.push(init.body as FormData)
      return post(init.body as FormData)
    }
    return Response.json(options)
  })
  vi.stubGlobal('fetch', fetchMock)
  return { posts, fetchMock }
}

const file = (name: string, size = 10) => {
  const f = new File(['x'], name)
  Object.defineProperty(f, 'size', { value: size })
  return f
}

const addFiles = (...files: File[]) =>
  fireEvent.change(screen.getByTestId('file-input'), { target: { files } })

const rows = () => within(screen.getByRole('list', { name: /Attachments/ })).queryAllByRole('listitem')

const optionTexts = (label: string) =>
  within(screen.getByLabelText(label)).getAllByRole('option').map((o) => o.textContent)

async function renderPage(onLogged = vi.fn()) {
  render(<LogDefectPage onLogged={onLogged} />)
  await screen.findByLabelText('Project')
  return onLogged
}

async function fillValid() {
  await user.type(screen.getByLabelText('Title'), 'Card number accepts 20 digits')
  await user.type(screen.getByLabelText('Description'), 'Typing past 19 digits is allowed.')
  await user.selectOptions(screen.getByLabelText('Project'), 'co')
  await user.selectOptions(screen.getByLabelText('Component'), 'Payment form')
}

describe('LogDefectPage', () => {
  beforeEach(() => {
    vi.stubGlobal('crypto', { randomUUID: () => 'req-1' })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('shows the reporter read-only', async () => {
    mockApi()
    await renderPage()
    expect(screen.getByText('Priya Kowalski (you)')).toBeInTheDocument()
  })

  it('AC3: submitting the empty form logs nothing and explains why', async () => {
    const { fetchMock } = mockApi()
    await renderPage()
    await user.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(screen.getByText(/No defect logged\./)).toBeInTheDocument()
    expect(screen.getByText('Enter a title.')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('AC5: components follow the selected project', async () => {
    mockApi()
    await renderPage()
    await user.selectOptions(screen.getByLabelText('Project'), 'co')
    expect(optionTexts('Component')).toEqual(['Select a component', 'Cart', 'Payment form', 'Order summary'])
    await user.selectOptions(screen.getByLabelText('Project'), 'mo')
    expect(optionTexts('Component')).toEqual(['Select a component', 'Login', 'Push notifications'])
  })

  it('AC12: a project with no components says so and disables the component', async () => {
    mockApi()
    await renderPage()
    await user.selectOptions(screen.getByLabelText('Project'), 'wh')
    expect(screen.getByLabelText('Component')).toBeDisabled()
    expect(optionTexts('Component')).toEqual(['No components defined'])
  })

  it('AC13: a project with no components blocks the submit', async () => {
    const { fetchMock } = mockApi()
    await renderPage()
    await user.type(screen.getByLabelText('Title'), 'Stock count')
    await user.type(screen.getByLabelText('Description'), 'Negative quantity')
    await user.selectOptions(screen.getByLabelText('Project'), 'wh')
    await user.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(
      screen.getByText('No components defined for Warehouse portal. A defect needs a component, so it can’t be logged yet.'),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('AC2: a project the user is not a member of blocks the submit', async () => {
    const { fetchMock } = mockApi()
    await renderPage()
    await user.selectOptions(screen.getByLabelText('Project'), 'pay')
    expect(screen.getByText(/You are not a member of Payments gateway\./)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('logs the defect and reports it to the caller', async () => {
    const { posts } = mockApi()
    const onLogged = await renderPage()
    await fillValid()
    await user.click(screen.getByRole('button', { name: 'Log defect' }))
    await waitFor(() => expect(onLogged).toHaveBeenCalledWith(expect.objectContaining({ displayId: 'DEF-1071' })))
    expect(posts[0].get('projectId')).toBe('co')
    expect(posts[0].get('clientRequestId')).toBe('req-1')
  })

  it('disables the button while sending so a double click posts once', async () => {
    let release: (r: Response) => void = () => {}
    const { posts } = mockApi(() => new Promise<Response>((resolve) => (release = resolve)))
    await renderPage()
    await fillValid()
    const button = screen.getByRole('button', { name: 'Log defect' })
    await user.click(button)
    expect(screen.getByRole('button', { name: 'Logging defect…' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Logging defect…' }))
    expect(posts).toHaveLength(1)
    release(Response.json({ id: 'u1', displayId: 'DEF-1071' }, { status: 201 }))
  })

  it('AC14: a sixth file is not added', async () => {
    mockApi()
    await renderPage()
    addFiles(...['a', 'b', 'c', 'd', 'e'].map((n) => file(`${n}.png`)))
    expect(rows()).toHaveLength(5)
    addFiles(file('f.png'))
    expect(screen.getByText(/A defect can have up to 5 files\./)).toBeInTheDocument()
    expect(rows()).toHaveLength(5)
  })

  it('AC15/AC16: 10 MB is added, just over is refused', async () => {
    mockApi()
    await renderPage()
    addFiles(file('full-session.png', 10 * 1_048_576))
    expect(rows()).toHaveLength(1)
    addFiles(file('big.png', 10 * 1_048_576 + 1))
    expect(screen.getByText(/10 MB per file/)).toBeInTheDocument()
    expect(rows()).toHaveLength(1)
  })

  it('AC17: an executable is not added', async () => {
    mockApi()
    await renderPage()
    addFiles(file('installer.exe'))
    expect(screen.getByText(/\.exe files aren’t allowed/)).toBeInTheDocument()
    expect(rows()).toHaveLength(0)
  })

  it('AC18: PDF, Word, Excel and text files are added', async () => {
    mockApi()
    await renderPage()
    addFiles(file('a.pdf'), file('a.docx'), file('a.xlsx'), file('a.txt'))
    expect(rows()).toHaveLength(4)
  })

  it('AC8-AC10: a failed upload names the file, keeps the values and retries with the same request id', async () => {
    let calls = 0
    const { posts } = mockApi(() =>
      ++calls === 1
        ? Response.json(
            { code: 'attachment_failed', files: [{ fileName: 'console-output.txt', message: 'x' }] },
            { status: 422 },
          )
        : Response.json({ id: 'u1', displayId: 'DEF-1071' }, { status: 201 }),
    )
    const onLogged = await renderPage()
    await fillValid()
    addFiles(file('checkout-error.png'), file('console-output.txt'))
    await user.click(screen.getByRole('button', { name: 'Log defect' }))

    expect(await screen.findByText(/“console-output.txt” failed to upload/)).toBeInTheDocument()
    expect(screen.getByText('console-output.txt').closest('li')).toHaveClass('is-failed')
    expect(screen.getByLabelText('Title')).toHaveValue('Card number accepts 20 digits')
    expect(screen.getByLabelText('Description')).toHaveValue('Typing past 19 digits is allowed.')
    expect(screen.getByLabelText('Project')).toHaveValue('co')
    expect(screen.getByLabelText('Component')).toHaveValue('Payment form')

    await user.click(screen.getByRole('button', { name: 'Log defect' }))
    await waitFor(() => expect(onLogged).toHaveBeenCalled())
    expect(posts[1].get('clientRequestId')).toBe(posts[0].get('clientRequestId'))
    expect(posts[1].getAll('files')).toHaveLength(2)
  })
})
