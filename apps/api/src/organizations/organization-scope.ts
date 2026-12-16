import { Principal } from '../auth/principal';

export type OrganizationScope =
  | { kind: 'all' }
  | { kind: 'organization'; organizationId: string }
  | { kind: 'assigned'; consultantId: string };

export function scopeFor(p: Principal): OrganizationScope {
  switch (p.role) {
    case 'wfc_admin':
      return { kind: 'all' };
    case 'fundraising_consultant':
      return { kind: 'assigned', consultantId: p.userId };
    default:
      return { kind: 'organization', organizationId: p.organizationId ?? '' };
  }
}

export function canAccessOrganization(
  p: Principal,
  organizationId: string,
  assignedConsultantId?: string | null,
): boolean {
  const scope = scopeFor(p);
  switch (scope.kind) {
    case 'all':
      return true;
    case 'organization':
      return scope.organizationId !== '' && scope.organizationId === organizationId;
    case 'assigned':
      return assignedConsultantId != null && assignedConsultantId === scope.consultantId;
  }
}
