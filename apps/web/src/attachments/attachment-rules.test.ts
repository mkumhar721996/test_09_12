import { describe, expect, it } from 'vitest'
import { checkFile, MAX_FILE_BYTES } from './attachment-rules'

const fileOfSize = (bytes: number, name: string) => {
  const file = new File(['x'], name)
  Object.defineProperty(file, 'size', { value: bytes })
  return file
}

describe('checkFile', () => {
  it('AC15: accepts a file of exactly 10 MB', () => {
    expect(checkFile(fileOfSize(MAX_FILE_BYTES, 'full-session.png'), 1)).toBeNull()
  })

  it('AC16: refuses a file just over 10 MB', () => {
    expect(checkFile(fileOfSize(MAX_FILE_BYTES + 1, 'x.png'), 0)).toContain('10 MB per file')
  })

  it('AC17: refuses an executable', () => {
    expect(checkFile(new File(['x'], 'installer.exe'), 0)).toContain('.exe files aren’t allowed')
  })

  it.each(['a.pdf', 'a.doc', 'a.docx', 'a.xls', 'a.xlsx', 'a.txt', 'a.png'])('AC18: accepts %s', (name) => {
    expect(checkFile(new File(['x'], name), 0)).toBeNull()
  })

  it('AC14: refuses a sixth file', () => {
    expect(checkFile(new File(['x'], 'a.png'), 5)).toBe('A defect can have up to 5 files.')
  })
})
