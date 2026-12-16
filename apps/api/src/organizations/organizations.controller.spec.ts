import { Principal } from '../auth/principal';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationRow, OrganizationsRepository } from './organizations.repository';
import { scopeFor } from './organization-scope';

const orgs: (OrganizationRow & { consultantId: string | null })[] = [
  { id: 'A', name: 'Org A', address: '1 A St', admin: 'Ann', consultantId: null },
  { id: 'B', name: 'Org B', address: '2 B St', admin: 'Bob', consultantId: 'fc1' },
];

// Mirrors what the database policy does, so the controller wiring is tested on its own.
const fakeRepo = {
  listFor: async (p: Principal) => {
    const scope = scopeFor(p);
    return orgs
      .filter(
        (o) =>
          scope.kind === 'all' ||
          (scope.kind === 'organization' && o.id === scope.organizationId) ||
          (scope.kind === 'assigned' && o.consultantId === scope.consultantId),
      )
      .map(({ consultantId: _c, ...row }) => row);
  },
} as unknown as OrganizationsRepository;

const controller = new OrganizationsController(new OrganizationsService(fakeRepo));
const req = (principal: Principal) => ({ principal }) as never;
const ids = async (p: Principal) => (await controller.list(req(p))).map((o) => o.id);

describe('OrganizationsController', () => {
  it.each(['org_admin', 'org_staff'] as const)('%s of A lists exactly A', async (role) => {
    expect(await ids({ userId: 'u', role, organizationId: 'A' })).toEqual(['A']);
  });

  it('wfc_admin lists A and B', async () => {
    expect(await ids({ userId: 'u', role: 'wfc_admin', organizationId: null })).toEqual(['A', 'B']);
  });

  it('fundraising_consultant lists only assigned organizations', async () => {
    expect(await ids({ userId: 'fc1', role: 'fundraising_consultant', organizationId: null })).toEqual(['B']);
    expect(await ids({ userId: 'fc2', role: 'fundraising_consultant', organizationId: null })).toEqual([]);
  });

  it('returns id, name, address and admin', async () => {
    const [row] = await controller.list(req({ userId: 'u', role: 'org_admin', organizationId: 'A' }));
    expect(row).toEqual({ id: 'A', name: 'Org A', address: '1 A St', admin: 'Ann' });
  });
});
