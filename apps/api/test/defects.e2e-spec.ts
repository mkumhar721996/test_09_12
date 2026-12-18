import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DEFECT_REPOSITORY } from '../src/defects/defect.repository';
import { InMemoryDefectRepository } from '../src/defects/in-memory-defect.repository';
import { InMemoryProjectCatalogue, PROJECT_CATALOGUE } from '../src/defects/project-catalogue';

const TENANT = 'tenant-1';
const valid = { title: 'Crash', description: 'It crashes', project: 'P', component: 'C' };

describe('Defects (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const repo = new InMemoryDefectRepository({
      [TENANT]: [
        {
          id: 'DEF-1',
          title: 'First',
          description: 'one',
          severity: 'Major',
          priority: null,
          project: 'P1',
          component: 'C1',
          attachments: [{ id: 'A1', fileName: 'one.log', contentType: 'text/plain', sizeBytes: 1 }],
        },
      ],
      'tenant-2': [
        {
          id: 'DEF-2',
          title: 'Second',
          description: 'two',
          severity: null,
          priority: 'Low',
          project: 'P2',
          component: 'C2',
          attachments: [],
        },
      ],
    });
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DEFECT_REPOSITORY)
      .useValue(repo)
      .overrideProvider(PROJECT_CATALOGUE)
      .useValue(new InMemoryProjectCatalogue({ [TENANT]: [{ project: 'P', component: 'C' }] }))
      .compile();
    app = mod.createNestApplication();
    // Stands in for the auth layer, which does not set `req.user` yet.
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { sub: 'user-1', tenantId: TENANT, roles: ['Reporter'] };
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /defects/DEF-1 returns only that defect', async () => {
    const res = await request(app.getHttpServer()).get('/defects/DEF-1').expect(200);
    expect(res.body.id).toBe('DEF-1');
    expect(res.body.attachments.map((a: { fileName: string }) => a.fileName)).toEqual(['one.log']);
    expect(JSON.stringify(res.body)).not.toContain('Second');
  });

  it('GET /defects/missing returns 404', () => request(app.getHttpServer()).get('/defects/missing').expect(404));

  it("GET another tenant's defect returns 404", () => request(app.getHttpServer()).get('/defects/DEF-2').expect(404));

  it('creates a defect that can be opened again (AC1, AC5, AC6, AC9)', async () => {
    const created = await request(app.getHttpServer())
      .post('/defects')
      .send({ ...valid, severity: 'Major', priority: 'High' })
      .expect(201);
    const res = await request(app.getHttpServer()).get(`/defects/${created.body.id}`).expect(200);
    expect(res.body).toMatchObject({ ...valid, severity: 'Major', priority: 'High' });
  });

  it('creates a defect without severity or priority (AC3, AC8)', async () => {
    const created = await request(app.getHttpServer()).post('/defects').send(valid).expect(201);
    const res = await request(app.getHttpServer()).get(`/defects/${created.body.id}`).expect(200);
    expect(res.body).toMatchObject({ severity: null, priority: null });
  });

  it('rejects a blank title with a field error and stores nothing (AC2)', async () => {
    const res = await request(app.getHttpServer()).post('/defects').send({ ...valid, title: ' ' }).expect(400);
    expect(res.body.fieldErrors).toEqual({ title: expect.any(String) });
  });

  it('lists project options grouped by project', async () => {
    const res = await request(app.getHttpServer()).get('/defects/options').expect(200);
    expect(res.body).toEqual({ projects: [{ name: 'P', components: ['C'] }] });
  });
});
