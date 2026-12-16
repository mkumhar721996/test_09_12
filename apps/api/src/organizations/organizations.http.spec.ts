import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { TOKEN_VERIFIER } from '../auth/auth.guard';
import { ORGANIZATIONS_REPOSITORY } from './organizations.repository';

const orgs = [
  { id: 'A', name: 'Org A', address: '1 A St', admin: 'Ann' },
  { id: 'B', name: 'Org B', address: '2 B St', admin: 'Bob' },
];

describe('GET /organizations (HTTP wiring)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({
        verify: async (token: string) =>
          token === 'staff-a'
            ? { sub: 'u1', wfc_role: 'org_staff', org_id: 'A' }
            : (() => {
                throw new Error('invalid');
              })(),
      })
      .overrideProvider(ORGANIZATIONS_REPOSITORY)
      .useValue({
        listFor: async (p: { organizationId: string | null }) => orgs.filter((o) => o.id === p.organizationId),
      })
      .compile();
    app = mod.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('returns 401 without a token', () => request(app.getHttpServer()).get('/organizations').expect(401));

  it('returns only organization A for Org Staff of A', () =>
    request(app.getHttpServer())
      .get('/organizations')
      .set('Authorization', 'Bearer staff-a')
      .expect(200)
      .expect([orgs[0]]));

  it('keeps /health public', () => request(app.getHttpServer()).get('/health').expect(200));
});
