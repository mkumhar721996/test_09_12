import { ApiError, type Defect } from './defects-api'

const BASE = '/api/defects'

export interface LogProject {
  id: string
  name: string
  member: boolean
  components: string[]
}

export interface LogOptions {
  reporter: string
  projects: LogProject[]
}

export interface LogFields {
  title: string
  description: string
  projectId: string
  component: string
}

export interface FailedFile {
  fileName: string
  message: string
}

/** The server refused one or more attachments; no defect was logged. */
export class AttachmentFailedError extends Error {
  constructor(readonly files: FailedFile[]) {
    super('Attachment failed')
    this.name = 'AttachmentFailedError'
  }
}

export async function getLogOptions(): Promise<LogOptions> {
  const res = await fetch(`${BASE}/log-options`, { credentials: 'include', cache: 'no-store' })
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as LogOptions
}

export async function logDefect(fields: LogFields, files: File[], clientRequestId: string): Promise<Defect> {
  const body = new FormData()
  for (const [key, value] of Object.entries({ ...fields, clientRequestId })) body.append(key, value)
  for (const file of files) body.append('files', file)
  const res = await fetch(BASE, { method: 'POST', body, credentials: 'include' })
  if (res.status === 422) {
    const payload = (await res.json().catch(() => null)) as { code?: string; files?: FailedFile[] } | null
    if (payload?.code === 'attachment_failed' && payload.files) throw new AttachmentFailedError(payload.files)
  }
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as Defect
}

export async function listDefects(): Promise<Defect[]> {
  const res = await fetch(BASE, { credentials: 'include', cache: 'no-store' })
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as Defect[]
}
