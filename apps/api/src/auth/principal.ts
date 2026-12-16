export const ROLES = ['wfc_admin', 'fundraising_consultant', 'org_admin', 'org_staff'] as const;
export type Role = (typeof ROLES)[number];

export interface Principal {
  userId: string;
  role: Role;
  organizationId: string | null;
}
