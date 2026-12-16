import { OrganizationsService } from './organizations.service';
import { scopeFor } from './organization-scope';

describe('OrganizationsService', () => {
  it.each(['org_admin', 'org_staff'] as const)(
    '%s lists only their own organization',
    async (role) => {
      const repo = { list: jest.fn().mockResolvedValue([{ id: 'A', name: 'Org A' }]) };
      const svc = new OrganizationsService(repo);
      const out = await svc.listFor({ id: 'u1', role, organizationId: 'A' });
      expect(repo.list).toHaveBeenCalledWith({ kind: 'organization', organizationId: 'A' });
      expect(out).toEqual([{ id: 'A', name: 'Org A' }]);
    },
  );

  it('lists nothing for an org user with no organization', () => {
    expect(scopeFor({ id: 'u1', role: 'org_admin', organizationId: null })).toEqual({
      kind: 'none',
    });
    expect(scopeFor({ id: 'u1', role: 'org_staff', organizationId: null })).toEqual({
      kind: 'none',
    });
  });

  it('lets a WFC Admin see all', () => {
    expect(scopeFor({ id: 'w', role: 'wfc_admin', organizationId: null })).toEqual({
      kind: 'all',
    });
  });

  it('limits a Fundraising Consultant to assigned organizations', () => {
    expect(scopeFor({ id: 'fc1', role: 'fundraising_consultant', organizationId: null })).toEqual({
      kind: 'assigned',
      consultantId: 'fc1',
    });
  });
});
