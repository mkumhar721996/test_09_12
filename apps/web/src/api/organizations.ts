export interface OrganizationSummary {
  id: string
  name: string
}

export async function fetchOrganizations(): Promise<OrganizationSummary[]> {
  const res = await fetch('/api/organizations')
  if (!res.ok) {
    throw new Error(`Could not load organizations (${res.status})`)
  }
  return res.json()
}
