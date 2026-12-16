import type { ContactDetails, EmployeeSelfView } from './types'

export class NotFoundError extends Error {
  constructor() {
    super('Employee record not found')
    this.name = 'NotFoundError'
  }
}

// Seam for the Okta sign-in flow (ADR-0010), delivered separately.
let tokenSource: () => Promise<string> | string = () => ''

export function setAccessTokenSource(source: () => Promise<string> | string) {
  tokenSource = source
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await tokenSource()
  const res = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 404) throw new NotFoundError()
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  return (await res.json()) as T
}

export const getMyEmployee = () => call<EmployeeSelfView>('GET', '/me/employee')

export const getEmployee = (id: string) =>
  call<EmployeeSelfView>('GET', `/employees/${encodeURIComponent(id)}`)

export const updateMyContact = (contact: ContactDetails) =>
  call<EmployeeSelfView>('PATCH', '/me/employee/contact', contact)
