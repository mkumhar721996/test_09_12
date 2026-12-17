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

export type AccessTokenSource = () => string | null | Promise<string | null>

export type FetchOrganizationDetailOptions = {
  signal?: AbortSignal
  // Supplies the Okta access token (ADR-0010); the sign-in work (STORY-046) provides it.
  getAccessToken?: AccessTokenSource
}

export async function fetchOrganizationDetail(
  id: string,
  { signal, getAccessToken }: FetchOrganizationDetailOptions = {},
): Promise<OrganizationDetail> {
  const token = getAccessToken ? await getAccessToken() : null
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`/organizations/${encodeURIComponent(id)}`, { signal, headers })
  if (!response.ok) {
    throw new Error(`Organization details request failed with ${response.status}`)
  }
  return (await response.json()) as OrganizationDetail
}
