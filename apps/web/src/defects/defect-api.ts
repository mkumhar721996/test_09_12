import type { Defect } from './defect.types'

export class DefectNotFoundError extends Error {
  constructor() {
    super('Defect not found')
    this.name = 'DefectNotFoundError'
  }
}

export async function fetchDefect(id: string): Promise<Defect> {
  const res = await fetch(`/api/defects/${encodeURIComponent(id)}`)
  if (res.status === 404) throw new DefectNotFoundError()
  if (!res.ok) throw new Error(`Failed to load defect (${res.status})`)
  return (await res.json()) as Defect
}
