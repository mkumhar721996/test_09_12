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
    component: 'Web App / Payslips',
    severity: 'Major',
    priority: 'High',
    project: 'Payroll',
    attachments: [{ id: 'A1', fileName: 'trace.log', contentType: 'text/plain', sizeBytes: 12 }],
    reporter: 'Amara Okafor',
    reportedAt: '2026-12-11',
    version: 1,
    status: 'Open',
    assignee: 'Maya Okafor',
    updatedAt: '2026-12-11T09:00:00.000Z',
  },
];

describe('DefectsController', () => {
  let app: INestApplication;
  let role: string | undefined;

  beforeEach(async () => {
    role = undefined;
    const moduleRef = await Test.createTestingModule({
      controllers: [DefectsController],
      providers: [
        DefectsService,
        { provide: DEFECT_REPOSITORY, useValue: new InMemoryDefectRepository(seed) },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use((req: { user?: { role: string } }, _res: unknown, next: () => void) => {
      if (role) req.user = { role };
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  describe('GET /defects', () => {
    it('AC5: answers 401 without a user', async () => {
      await request(app.getHttpServer()).get('/defects').expect(401);
    });

    it.each(['reporter', 'developer', 'qa_tester', 'manager_admin'])('AC5: %s sees the defects', async (r) => {
      role = r;
      const res = await request(app.getHttpServer()).get('/defects').expect(200);
      expect(res.body.items.map((d: Defect) => d.id)).toEqual(['DEF-0141']);
      expect(res.body.total).toBe(1);
    });

    it('AC8: a filter that matches nothing returns an empty page', async () => {
      role = 'developer';
      const res = await request(app.getHttpServer()).get('/defects?status=Closed&severity=Major').expect(200);
      expect(res.body).toEqual({ items: [], total: 0 });
    });

    it('AC3: an unknown sort column is a 400', async () => {
      role = 'developer';
      await request(app.getHttpServer()).get('/defects?sort=bogus').expect(400);
    });
  });

  it('rejects an update with no user', async () => {
    await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, title: 'X' }).expect(401);
  });

  it('returns the defect with its attachments', async () => {
    const res = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
    expect(res.body.attachments.map((a: { fileName: string }) => a.fileName)).toEqual(['trace.log']);
  });

  it('answers 404 when the defect does not exist', async () => {
    await request(app.getHttpServer()).get('/defects/NOPE').expect(404);
  });

  it('forbids a reporter from changing severity', async () => {
    role = 'reporter';
    await request(app.getHttpServer())
      .patch('/defects/DEF-0141')
      .send({ expectedVersion: 1, severity: 'Trivial' })
      .expect(403);
  });

  it('lets a QA/Tester change the title and returns the new version', async () => {
    role = 'qa_tester';
    const res = await request(app.getHttpServer())
      .patch('/defects/DEF-0141')
      .send({ expectedVersion: 1, title: 'New title' })
      .expect(200);
    expect(res.body.version).toBe(2);
    const read = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
    expect(read.body.title).toBe('New title');
  });

  it('returns the signed-in role from the session route', async () => {
    role = 'developer';
    const res = await request(app.getHttpServer()).get('/defects/session').expect(200);
    expect(res.body).toEqual({ role: 'developer' });
  });

  it('answers 409 for a stale version', async () => {
    role = 'qa_tester';
    await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, title: 'A' });
    await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, title: 'B' }).expect(409);
  });
});
