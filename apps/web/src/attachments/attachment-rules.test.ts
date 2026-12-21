import { describe, it, expect } from 'vitest'
import { checkFile } from './attachment-rules'

const MB = 1_048_576
const fileOfSize = (size: number, name: string) => {
  const f = new File(['x'], name)
  Object.defineProperty(f, 'size', { value: size })
  return f
}

describe('checkFile', () => {
  it('AC15: accepts exactly 10 MB as the second file', () => {
    expect(checkFile(fileOfSize(10 * MB, 'full-session.png'), 1)).toBeNull()
  })

  it('AC16: refuses a file just over 10 MB', () => {
    expect(checkFile(fileOfSize(10 * MB + 1, 'x.png'), 0)).toContain('10 MB per file')
  })

  it('AC17: refuses an executable', () => {
    expect(checkFile(new File(['x'], 'installer.exe'), 0)).toContain('.exe files aren’t allowed')
  })

  it('AC14: refuses a sixth file', () => {
    expect(checkFile(new File(['x'], 'a.txt'), 5)).toBe('A defect can have up to 5 files.')
  })

  it.each(['a.pdf', 'a.doc', 'a.docx', 'a.xls', 'a.xlsx', 'a.txt', 'a.PNG'])('AC18: accepts %s', (name) => {
    expect(checkFile(new File(['x'], name), 0)).toBeNull()
  })
})
