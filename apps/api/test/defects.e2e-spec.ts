import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DEFECT_REPOSITORY } from '../src/defects/defect.repository';
import { InMemoryDefectRepository } from '../src/defects/in-memory-defect.repository';

describe('Defects (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const repo = new InMemoryDefectRepository(
      [
        {
          id: 'DEF-1',
          title: 'First',
          description: 'one',
          severity: 'Major',
          priority: null,
          project: 'P1',
          component: 'C1',
          attachments: [{ id: 'A1', fileName: 'one.log', contentType: 'text/plain', sizeBytes: 1 }],
          reporter: 'R1',
          reportedAt: '2026-12-01',
          version: 1,
        },
        {
          id: 'DEF-2',
          title: 'Second',
          description: 'two',
          severity: null,
          priority: 'Low',
          project: 'P2',
          component: null,
          attachments: [{ id: 'A2', fileName: 'two.log', contentType: 'text/plain', sizeBytes: 2 }],
          reporter: 'R2',
          reportedAt: '2026-12-02',
          version: 1,
        },
      ],
      'tenant-a',
    );
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DEFECT_REPOSITORY)
      .useValue(repo)
      .compile();
    app = mod.createNestApplication();
    // Stands in for the auth story's validated-JWT middleware.
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { sub: 'Tess Tester', tenantId: 'tenant-a', roles: ['QA/Tester'] };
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

  it('GET /defects/missing returns 404', () =>
    request(app.getHttpServer()).get('/defects/missing').expect(404));

  it('AC10: after a conflict, GET returns the winner title and version 2', async () => {
    await request(app.getHttpServer()).patch('/defects/DEF-2').send({ expectedVersion: 1, title: 'Winner' }).expect(200);
    await request(app.getHttpServer()).patch('/defects/DEF-2').send({ expectedVersion: 1, title: 'Loser' }).expect(409);
    const res = await request(app.getHttpServer()).get('/defects/DEF-2').expect(200);
    expect(res.body).toMatchObject({ title: 'Winner', version: 2 });
  });
});
