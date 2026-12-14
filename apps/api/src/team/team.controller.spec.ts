import { Controller, INestApplication, Injectable, NestMiddleware } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { EmployeeDirectory, TeamMember } from './employee-directory';
import { Principal } from './principal';
import { TeamModule } from './team.module';

class FakeDirectory extends EmployeeDirectory {
  rows: TeamMember[] = [];
  async findDirectReports(): Promise<TeamMember[]> {
    return this.rows;
  }
}

// Stands in for the Okta JWT validation (ADR-0010): the test sends the principal as a header.
@Injectable()
class HeaderPrincipalMiddleware implements NestMiddleware {
  use(req: { headers: Record<string, string>; principal?: Principal }, _res: unknown, next: () => void) {
    const raw = req.headers['x-test-principal'];
    if (raw) req.principal = JSON.parse(raw);
    next();
  }
}

describe('TeamController', () => {
  let app: INestApplication;
  const directory = new FakeDirectory();
  const manager = JSON.stringify({ sub: 'm', tenantId: 't', roles: ['manager'] });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [TeamModule] })
      .overrideProvider(EmployeeDirectory)
      .useValue(directory)
      .compile();
    app = moduleRef.createNestApplication();
    app.use((req: any, res: any, next: any) => new HeaderPrincipalMiddleware().use(req, res, next));
    await app.init();
  });
  afterAll(() => app.close());

  it('shows name, job title and employment type of a direct report', async () => {
    directory.rows = [
      { id: 'e1', name: 'Amara Okafor', jobTitle: 'Senior accountant', employmentType: 'Full-time, permanent' },
    ];
    const res = await request(app.getHttpServer()).get('/team/direct-reports').set('x-test-principal', manager);
    expect(res.status).toBe(200);
    expect(res.body.directReports[0]).toEqual({
      id: expect.any(String),
      name: 'Amara Okafor',
      jobTitle: 'Senior accountant',
      employmentType: 'Full-time, permanent',
    });
    expect(Object.keys(res.body.directReports[0])).not.toContain('salary');
  });

  it('returns an empty list for a manager with no direct reports', async () => {
    directory.rows = [];
    const res = await request(app.getHttpServer()).get('/team/direct-reports').set('x-test-principal', manager);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ directReports: [] });
  });

  it('answers 403 without the manager role', async () => {
    const employee = JSON.stringify({ sub: 'e', tenantId: 't', roles: ['employee'] });
    const res = await request(app.getHttpServer()).get('/team/direct-reports').set('x-test-principal', employee);
    expect(res.status).toBe(403);
  });

  it('answers 401 without a principal', async () => {
    const res = await request(app.getHttpServer()).get('/team/direct-reports');
    expect(res.status).toBe(401);
  });
});
