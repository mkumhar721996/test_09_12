import type { Defect, DefectFieldErrors, DefectOptions, NewDefectInput } from './defect.types'

export class DefectNotFoundError extends Error {
  constructor() {
    super('Defect not found')
    this.name = 'DefectNotFoundError'
  }
}

export class DefectValidationError extends Error {
  constructor(readonly fieldErrors: DefectFieldErrors) {
    super('The defect was not created')
    this.name = 'DefectValidationError'
  }
}

export async function createDefect(input: NewDefectInput): Promise<Defect> {
  const res = await fetch('/api/defects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (res.status === 400) {
    const body = (await res.json().catch(() => ({}))) as { fieldErrors?: DefectFieldErrors }
    if (body.fieldErrors) throw new DefectValidationError(body.fieldErrors)
  }
  if (!res.ok) throw new Error(`Failed to create defect (${res.status})`)
  return (await res.json()) as Defect
}

export async function fetchOptions(): Promise<DefectOptions> {
  const res = await fetch('/api/defects/options')
  if (!res.ok) throw new Error(`Failed to load options (${res.status})`)
  return (await res.json()) as DefectOptions
}

export async function fetchDefect(id: string): Promise<Defect> {
  const res = await fetch(`/api/defects/${encodeURIComponent(id)}`)
  if (res.status === 404) throw new DefectNotFoundError()
  if (!res.ok) throw new Error(`Failed to load defect (${res.status})`)
  return (await res.json()) as Defect
}
