export interface TeamMember {
  id: string
  name: string
  jobTitle: string
  employmentType: string
}

// Okta sign-in (ADR-0010) is not wired into the Web App yet; the access token is read from where that flow will store it.
const getAccessToken = () => sessionStorage.getItem('okta_access_token') ?? ''

export async function fetchDirectReports(): Promise<TeamMember[]> {
  const response = await fetch('/team/direct-reports', {
    headers: { Authorization: `Bearer ${getAccessToken()}` },
  })
  if (!response.ok) throw new Error(`Loading direct reports failed (${response.status})`)
  const body: { directReports: TeamMember[] } = await response.json()
  return body.directReports
}
