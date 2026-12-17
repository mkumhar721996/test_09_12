import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { OrganizationsModule } from '../src/organizations/organizations.module';
import { OrganizationsRepository } from '../src/organizations/organizations.repository';
import { CurrentUser, OrganizationScope } from '../src/organizations/organization-scope';

const rows = [
  { id: 'C', name: 'Org C', consultantId: 'fc1' },
  { id: 'A', name: 'Org A', consultantId: 'fc1' },
  { id: 'B', name: 'Org B', consultantId: 'fc2' },
];

class InMemoryRepository extends OrganizationsRepository {
  async list(scope: OrganizationScope) {
    return rows
      .filter((r) => {
        if (scope.kind === 'all') return true;
        if (scope.kind === 'organization') return r.id === scope.organizationId;
        if (scope.kind === 'assigned') return r.consultantId === scope.consultantId;
        return false;
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ id, name }) => ({ id, name }));
  }
}

describe('Organizations (e2e)', () => {
  let app: INestApplication;
  let user: CurrentUser | undefined;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [OrganizationsModule] })
      .overrideProvider(OrganizationsRepository)
      .useClass(InMemoryRepository)
      .compile();
    app = mod.createNestApplication();
    app.use((req: { user?: CurrentUser }, _res: unknown, next: () => void) => {
      req.user = user;
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());

  it('lists all organizations for a WFC Admin, by name', async () => {
    user = { id: 'w', role: 'wfc_admin', organizationId: null };
    const res = await request(app.getHttpServer()).get('/organizations');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { id: 'A', name: 'Org A' },
      { id: 'B', name: 'Org B' },
      { id: 'C', name: 'Org C' },
    ]);
  });

  it('lists only assigned organizations for a Fundraising Consultant', async () => {
    user = { id: 'fc1', role: 'fundraising_consultant', organizationId: null };
    const res = await request(app.getHttpServer()).get('/organizations');
    expect(res.body.map((o: { id: string }) => o.id)).toEqual(['A', 'C']);
  });

  it.each(['org_admin', 'org_staff'] as const)('lists only their own for %s', async (role) => {
    user = { id: 'u', role, organizationId: 'A' };
    const res = await request(app.getHttpServer()).get('/organizations');
    expect(res.body.map((o: { id: string }) => o.id)).toEqual(['A']);
  });

  it('answers 401 without a user', async () => {
    user = undefined;
    const res = await request(app.getHttpServer()).get('/organizations');
    expect(res.status).toBe(401);
  });
});
