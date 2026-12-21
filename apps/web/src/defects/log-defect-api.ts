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

/** The server refused the defect because of its attachments; nothing was logged. */
export class AttachmentFailedError extends Error {
  constructor(readonly files: FailedFile[]) {
    super('An attachment failed to upload')
  }
}

export async function getLogOptions(): Promise<LogOptions> {
  const res = await fetch(`${BASE}/log-options`, { credentials: 'include' })
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as LogOptions
}

export async function logDefect(fields: LogFields, files: File[], clientRequestId: string): Promise<Defect> {
  const form = new FormData()
  for (const [key, value] of Object.entries({ ...fields, clientRequestId })) form.append(key, value)
  for (const file of files) form.append('files', file)
  const res = await fetch(BASE, { method: 'POST', body: form, credentials: 'include' })
  if (res.status === 422) {
    const body = (await res.json().catch(() => ({}))) as { code?: string; files?: FailedFile[] }
    if (body.code === 'attachment_failed' && body.files) throw new AttachmentFailedError(body.files)
  }
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as Defect
}

export async function listDefects(): Promise<Defect[]> {
  const res = await fetch(BASE, { credentials: 'include', cache: 'no-store' })
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as Defect[]
}
