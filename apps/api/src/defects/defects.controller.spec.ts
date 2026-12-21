import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { DEFECT_REPOSITORY } from './defect.repository';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { Defect } from './defect.types';

const seed: Defect[] = [
  {
    id: 'DEF-0141',
    title: 'Old title',
    description: 'Body',
    component: 'Web App / Payments',
    severity: 'Major',
    priority: 'High',
    project: 'Payroll',
    attachments: [{ id: 'A1', fileName: 'trace.log', contentType: 'text/plain', sizeBytes: 12 }],
    reporter: 'Amara Okafor',
    reportedAt: '2026-12-11',
    version: 1,
  },
];

describe('DefectsController', () => {
  let app: INestApplication;
  let roles: string[] | undefined;
  let tenantId: string;

  beforeEach(async () => {
    roles = undefined;
    tenantId = 'tenant-a';
    const moduleRef = await Test.createTestingModule({
      controllers: [DefectsController],
      providers: [
        DefectsService,
        { provide: DEFECT_REPOSITORY, useValue: new InMemoryDefectRepository(seed, 'tenant-a') },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    // Stands in for the auth story's validated-JWT middleware.
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      if (roles) req.user = { sub: 'Amara Okafor', tenantId, roles };
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  const patch = (body: object) => request(app.getHttpServer()).patch('/defects/DEF-0141').send(body);

  it('rejects an update with no user', async () => {
    await patch({ expectedVersion: 1, title: 'X' }).expect(401);
  });

  it('rejects a user whose roles are all unknown', async () => {
    roles = ['Viewer'];
    await patch({ expectedVersion: 1, title: 'X' }).expect(401);
  });

  it('AC1: returns the defect with its attachments', async () => {
    roles = ['Reporter'];
    const res = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
    expect(res.body.attachments.map((a: { fileName: string }) => a.fileName)).toEqual(['trace.log']);
  });

  it('answers 404 when the defect does not exist', async () => {
    roles = ['Reporter'];
    await request(app.getHttpServer()).get('/defects/NOPE').expect(404);
  });

  it('answers 404 for another tenant', async () => {
    roles = ['Reporter'];
    tenantId = 'tenant-b';
    await request(app.getHttpServer()).get('/defects/DEF-0141').expect(404);
  });

  it.each([['Reporter'], ['Developer']])('AC5: forbids a %s from changing severity or priority', async (label) => {
    roles = [label];
    await patch({ expectedVersion: 1, severity: 'Trivial' }).expect(403);
    await patch({ expectedVersion: 1, priority: 'Low' }).expect(403);
  });

  it.each([['QA/Tester'], ['Manager/Admin']])('AC3, AC4: lets a %s change severity and priority', async (label) => {
    roles = [label];
    await patch({ expectedVersion: 1, severity: 'Minor' }).expect(200);
    const res = await patch({ expectedVersion: 2, priority: 'Low' }).expect(200);
    expect(res.body).toMatchObject({ severity: 'Minor', priority: 'Low', version: 3 });
  });

  it('lets a user holding several roles rate when one of them may', async () => {
    roles = ['Developer', 'QA/Tester'];
    await patch({ expectedVersion: 1, severity: 'Minor' }).expect(200);
  });

  it('AC2: lets a Reporter change the title and returns the new version', async () => {
    roles = ['Reporter'];
    const res = await patch({ expectedVersion: 1, title: 'New title' }).expect(200);
    expect(res.body.version).toBe(2);
    const read = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
    expect(read.body.title).toBe('New title');
  });

  it('returns the signed-in role from the session route', async () => {
    roles = ['Developer'];
    const res = await request(app.getHttpServer()).get('/defects/session').expect(200);
    expect(res.body).toEqual({ role: 'developer' });
  });

  it('AC6: answers 409 with the current version for a stale version', async () => {
    roles = ['QA/Tester'];
    await patch({ expectedVersion: 1, title: 'A' }).expect(200);
    const res = await patch({ expectedVersion: 1, title: 'B' }).expect(409);
    expect(res.body.currentVersion).toBe(2);
  });
});
