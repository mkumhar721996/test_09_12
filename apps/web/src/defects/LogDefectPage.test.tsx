import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LogDefectPage from './LogDefectPage'
import { AttachmentFailedError, type LogOptions } from './log-defect-api'

const logDefect = vi.fn()
const getLogOptions = vi.fn()

vi.mock('./log-defect-api', async () => {
  const actual = await vi.importActual<typeof import('./log-defect-api')>('./log-defect-api')
  return {
    ...actual,
    getLogOptions: () => getLogOptions(),
    logDefect: (...args: unknown[]) => logDefect(...args),
  }
})

const options: LogOptions = {
  reporter: 'Priya Kowalski',
  projects: [
    { id: 'co', name: 'Checkout web', member: true, components: ['Cart', 'Payment form', 'Order summary'] },
    { id: 'mo', name: 'Mobile app', member: true, components: ['Login', 'Push notifications'] },
    { id: 'wh', name: 'Warehouse portal', member: true, components: [] },
    { id: 'pay', name: 'Payments gateway', member: false, components: [] },
  ],
}

const MB = 1_048_576
const fileOfSize = (name: string, size: number) => {
  const f = new File(['x'], name)
  Object.defineProperty(f, 'size', { value: size })
  return f
}

const optionNames = (label: string) =>
  within(screen.getByLabelText(label)).getAllByRole('option').map((o) => o.textContent)

const fileRows = () => within(screen.getByRole('list', { name: /Attachments/ })).queryAllByRole('listitem')

async function renderPage(onLogged = vi.fn()) {
  render(<LogDefectPage onLogged={onLogged} />)
  await screen.findByLabelText('Title')
  return onLogged
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const fillValid = () => {
  type('Title', 'Card number accepts 20 digits')
  type('Description', 'Typing past 19 digits is allowed.')
  type('Project', 'co')
  type('Component', 'Payment form')
}
const addFiles = (...files: File[]) =>
  fireEvent.change(screen.getByLabelText('Add files', { selector: 'input' }), { target: { files } })

beforeEach(() => {
  logDefect.mockReset()
  getLogOptions.mockReset()
  getLogOptions.mockResolvedValue(options)
})

describe('LogDefectPage', () => {
  it('AC6: shows the reporter read-only', async () => {
    await renderPage()
    expect(screen.getByText('Priya Kowalski (you)')).toBeInTheDocument()
  })

  it('AC5: offers only the components of the chosen project', async () => {
    await renderPage()
    expect(screen.getByLabelText('Component')).toBeDisabled()
    type('Project', 'co')
    expect(optionNames('Component')).toEqual(['Select a component', 'Cart', 'Payment form', 'Order summary'])
    type('Project', 'mo')
    expect(optionNames('Component')).toEqual(['Select a component', 'Login', 'Push notifications'])
  })

  it('AC3: an empty form logs nothing and lists the problems', async () => {
    await renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(await screen.findByText(/No defect logged\./)).toBeInTheDocument()
    expect(screen.getByText('Enter a title.')).toBeInTheDocument()
    expect(screen.getByText('Enter a description.')).toBeInTheDocument()
    expect(screen.getByText('Select a project.')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveFocus()
    expect(logDefect).not.toHaveBeenCalled()
  })

  it('AC12/AC13: a project with no components blocks the submit', async () => {
    await renderPage()
    type('Title', 'Stock count negative')
    type('Description', 'Goes below zero.')
    type('Project', 'wh')
    expect(screen.getByLabelText('Component')).toBeDisabled()
    expect(within(screen.getByLabelText('Component')).getByText('No components defined')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(
      await screen.findByText('No components defined for Warehouse portal. A defect needs a component, so it can’t be logged yet.'),
    ).toBeInTheDocument()
    expect(logDefect).not.toHaveBeenCalled()
  })

  it('AC2: a project the user is not a member of blocks the submit', async () => {
    await renderPage()
    type('Title', 'Refund total')
    type('Description', 'Ignores shipping.')
    type('Project', 'pay')
    expect(
      screen.getByText(
        'You are not a member of Payments gateway. Choose a project you belong to, or ask its admin to add you.',
      ),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    await screen.findByText(/No defect logged\./)
    expect(logDefect).not.toHaveBeenCalled()
  })

  it('AC1/AC4: logs without attachments and reports the new defect', async () => {
    logDefect.mockResolvedValue({ id: 'u1', displayId: 'DEF-1071', reporter: 'Priya Kowalski' })
    const onLogged = await renderPage()
    fillValid()
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    await waitFor(() => expect(onLogged).toHaveBeenCalledWith(expect.objectContaining({ displayId: 'DEF-1071' })))
    expect(logDefect).toHaveBeenCalledWith(
      { title: 'Card number accepts 20 digits', description: 'Typing past 19 digits is allowed.', projectId: 'co', component: 'Payment form' },
      [],
      expect.any(String),
    )
  })

  it('a double click sends one request and the button is disabled while sending', async () => {
    let resolve: (v: unknown) => void = () => {}
    logDefect.mockReturnValue(new Promise((r) => (resolve = r)))
    await renderPage()
    fillValid()
    const button = screen.getByRole('button', { name: 'Log defect' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(await screen.findByRole('button', { name: 'Logging defect…' })).toBeDisabled()
    expect(logDefect).toHaveBeenCalledTimes(1)
    resolve({ id: 'u1', displayId: 'DEF-1071' })
  })

  it('AC8/AC9/AC10: a failed upload names the file, keeps the values and retries with the same request id', async () => {
    logDefect
      .mockRejectedValueOnce(new AttachmentFailedError([{ fileName: 'console-output.txt', message: 'x' }]))
      .mockResolvedValueOnce({ id: 'u1', displayId: 'DEF-1071' })
    const onLogged = await renderPage()
    fillValid()
    addFiles(new File(['a'], 'checkout-error.png'), new File(['b'], 'console-output.txt'))
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))

    expect(await screen.findByText(/“console-output.txt” failed to upload/)).toBeInTheDocument()
    expect(screen.getByText('console-output.txt').closest('li')).toHaveClass('is-failed')
    expect(screen.getByLabelText('Title')).toHaveValue('Card number accepts 20 digits')
    expect(screen.getByLabelText('Description')).toHaveValue('Typing past 19 digits is allowed.')
    expect(screen.getByLabelText('Project')).toHaveValue('co')
    expect(screen.getByLabelText('Component')).toHaveValue('Payment form')

    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    await waitFor(() => expect(onLogged).toHaveBeenCalled())
    expect(logDefect.mock.calls[1][2]).toBe(logDefect.mock.calls[0][2])
    expect(logDefect.mock.calls[1][1][0]).toBe(logDefect.mock.calls[0][1][0])
  })

  it('a network error marks every file failed and says the defect may not be logged', async () => {
    logDefect.mockRejectedValueOnce(new TypeError('network'))
    await renderPage()
    fillValid()
    addFiles(new File(['a'], 'a.png'))
    fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))
    expect(await screen.findByText(/may not have been logged/)).toBeInTheDocument()
    expect(screen.getByText('a.png').closest('li')).toHaveClass('is-failed')
  })

  it('AC14: a sixth file is not added', async () => {
    await renderPage()
    addFiles(...['a', 'b', 'c', 'd', 'e'].map((n) => new File(['x'], `${n}.txt`)))
    expect(fileRows()).toHaveLength(5)
    addFiles(new File(['x'], 'f.txt'))
    expect(screen.getByText(/“f.txt” was not added\. A defect can have up to 5 files\./)).toBeInTheDocument()
    expect(fileRows()).toHaveLength(5)
    expect(screen.getByText('5 of 5 files')).toBeInTheDocument()
  })

  it('AC15/AC16: exactly 10 MB is added, just over is not', async () => {
    await renderPage()
    addFiles(new File(['x'], 'first.txt'))
    addFiles(fileOfSize('full-session.png', 10 * MB))
    expect(fileRows()).toHaveLength(2)
    addFiles(fileOfSize('big.png', 10 * MB + 1))
    expect(screen.getByText(/10 MB per file/)).toBeInTheDocument()
    expect(fileRows()).toHaveLength(2)
  })

  it('AC17: an executable is not added', async () => {
    await renderPage()
    addFiles(new File(['x'], 'installer.exe'))
    expect(screen.getByText(/\.exe files aren’t allowed/)).toBeInTheDocument()
    expect(fileRows()).toHaveLength(0)
  })

  it('AC18: PDF, Word, Excel and text files are added', async () => {
    await renderPage()
    addFiles(...['a.pdf', 'a.docx', 'a.xlsx', 'a.txt'].map((n) => new File(['x'], n)))
    expect(fileRows()).toHaveLength(4)
  })

  it('removes a file', async () => {
    await renderPage()
    addFiles(new File(['x'], 'a.txt'))
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.txt' }))
    expect(fileRows()).toHaveLength(0)
  })
})
