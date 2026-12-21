export interface Attachment {
  id: string
  fileName: string
  contentType?: string
  sizeBytes: number
  uploadedBy: string
  createdAt: string
}

export interface AttachmentList {
  items: Attachment[]
  usedBytes: number
  limitBytes: number
}

export interface RejectedFile {
  fileName: string
  sizeBytes: number
  reason: 'type' | 'size' | 'quota'
  message: string
}

export interface UploadResult {
  attached: Attachment[]
  rejected: RejectedFile[]
}

const base = (defectId: string) => `/api/defects/${encodeURIComponent(defectId)}/attachments`

async function expectOk(res: Response, what: string): Promise<Response> {
  if (!res.ok) throw new Error(`${what} failed with status ${res.status}`)
  return res
}

export async function listAttachments(defectId: string): Promise<AttachmentList> {
  const res = await expectOk(await fetch(base(defectId), { credentials: 'include' }), 'Loading attachments')
  return res.json()
}

export async function uploadAttachments(defectId: string, files: File[]): Promise<UploadResult> {
  const body = new FormData()
  files.forEach((file) => body.append('files', file))
  const res = await expectOk(
    await fetch(base(defectId), { method: 'POST', body, credentials: 'include' }),
    'Attaching files',
  )
  return res.json()
}

export async function removeAttachment(defectId: string, attachmentId: string): Promise<void> {
  await expectOk(
    await fetch(`${base(defectId)}/${encodeURIComponent(attachmentId)}`, { method: 'DELETE', credentials: 'include' }),
    'Removing the attachment',
  )
}
