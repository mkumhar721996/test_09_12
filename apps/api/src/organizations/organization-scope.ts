export type Role = 'wfc_admin' | 'fundraising_consultant' | 'org_admin' | 'org_staff';

export interface CurrentUser {
  id: string;
  role: Role;
  organizationId: string | null;
}

export type OrganizationScope =
  | { kind: 'all' }
  | { kind: 'organization'; organizationId: string }
  | { kind: 'assigned'; consultantId: string }
  | { kind: 'none' };

export function scopeFor(user: CurrentUser): OrganizationScope {
  switch (user.role) {
    case 'wfc_admin':
      return { kind: 'all' };
    case 'fundraising_consultant':
      return { kind: 'assigned', consultantId: user.id };
    case 'org_admin':
    case 'org_staff':
      return user.organizationId
        ? { kind: 'organization', organizationId: user.organizationId }
        : { kind: 'none' };
    default:
      return { kind: 'none' };
  }
}
