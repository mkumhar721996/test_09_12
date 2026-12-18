export interface DefectAttachment {
  id: string
  fileName: string
  contentType: string
  sizeBytes: number
}

export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const
export const PRIORITIES = ['High', 'Medium', 'Low'] as const

export interface NewDefectInput {
  title: string
  description: string
  project: string
  component: string
  severity: string | null
  priority: string | null
}

export type DefectFieldErrors = Partial<Record<'title' | 'description' | 'component', string>>

export interface DefectOptions {
  projects: { name: string; components: string[] }[]
}

export interface Defect {
  id: string
  title: string
  description: string
  severity: string | null
  priority: string | null
  project: string
  component: string | null
  attachments: DefectAttachment[]
}
