import { canAccessOrganization, scopeFor } from './organization-scope';

describe('organization scope', () => {
  it.each(['org_admin', 'org_staff'] as const)('%s scope is their own organization only', (role) => {
    const p = { userId: 'u', role, organizationId: 'A' };
    expect(scopeFor(p)).toEqual({ kind: 'organization', organizationId: 'A' });
    expect(canAccessOrganization(p, 'A')).toBe(true);
    expect(canAccessOrganization(p, 'B')).toBe(false);
  });

  it('wfc_admin sees all', () => {
    const p = { userId: 'u', role: 'wfc_admin' as const, organizationId: null };
    expect(scopeFor(p)).toEqual({ kind: 'all' });
    expect(canAccessOrganization(p, 'B')).toBe(true);
  });

  it('fundraising_consultant sees assigned only', () => {
    const p = { userId: 'fc1', role: 'fundraising_consultant' as const, organizationId: null };
    expect(scopeFor(p)).toEqual({ kind: 'assigned', consultantId: 'fc1' });
    expect(canAccessOrganization(p, 'B', 'fc1')).toBe(true);
    expect(canAccessOrganization(p, 'B', 'fc2')).toBe(false);
    expect(canAccessOrganization(p, 'B')).toBe(false);
  });
});
