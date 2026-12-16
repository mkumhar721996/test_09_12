export interface Organization {
  id: string
  name: string
  address: string
  admin: string
}

export async function fetchOrganizations(accessToken: string): Promise<Organization[]> {
  const base = import.meta.env.VITE_API_URL ?? ''
  const res = await fetch(`${base}/organizations`, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) throw new Error(`Organizations request failed (${res.status})`)
  return res.json()
}
