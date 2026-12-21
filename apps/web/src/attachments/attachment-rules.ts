/** Client-side mirror of the API rules in apps/api/src/attachments/attachment-rules.ts. */
export const MAX_FILES = 5
export const MB = 1_048_576
export const MAX_FILE_BYTES = 10 * MB
export const ALLOWED_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'log',
  'txt',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
] as const

export const ACCEPT = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')

export const formatSize = (bytes: number) =>
  bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

/** Why a file cannot be added, or null when it can. `currentCount` is the files already added. */
export function checkFile(file: File, currentCount: number): string | null {
  if (currentCount >= MAX_FILES) return `A defect can have up to ${MAX_FILES} files.`
  const dot = file.name.lastIndexOf('.')
  const ext = dot < 0 ? '' : file.name.slice(dot + 1).toLowerCase()
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return `.${ext} files aren’t allowed. Use an image, PDF, Word, Excel or text file.`
  }
  if (file.size > MAX_FILE_BYTES) {
    return `It is ${formatSize(file.size)}; the limit is 10 MB per file.`
  }
  return null
}
