export type FundraisingConsultant = {
  name: string
  email: string | null
  phone: string | null
}

export type OrganizationDetail = {
  id: string
  name: string
  address: string
  admin: string
  createdBy: string
  createdAt: string // ISO date
  fundraisingConsultant: FundraisingConsultant | null
}

// The Okta bearer token is attached by the sign-in work's fetch wrapper (STORY-046);
// until it lands this calls the API with the browser's own fetch.
export async function fetchOrganizationDetail(
  id: string,
  signal?: AbortSignal,
): Promise<OrganizationDetail> {
  const response = await fetch(`/organizations/${encodeURIComponent(id)}`, { signal })
  if (!response.ok) {
    throw new Error(`Organization details request failed with ${response.status}`)
  }
  return (await response.json()) as OrganizationDetail
}
