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
    status: 'New',
    history: [],
  },
];

describe('DefectsController', () => {
  let app: INestApplication;
  let role: string | undefined;
  let sub: string | undefined;

  beforeEach(async () => {
    role = undefined;
    sub = undefined;
    const moduleRef = await Test.createTestingModule({
      controllers: [DefectsController],
      providers: [
        DefectsService,
        { provide: DEFECT_REPOSITORY, useValue: new InMemoryDefectRepository(seed) },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use((req: { user?: { role: string; sub?: string } }, _res: unknown, next: () => void) => {
      if (role) req.user = { role, sub };
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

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

  describe('POST /defects/:id/status', () => {
    const post = (body: object) => request(app.getHttpServer()).post('/defects/DEF-0141/status').send(body);

    it('returns the status on the defect', async () => {
      const res = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
      expect(res.body.status).toBe('New');
    });

    it('moves the defect forward and records the actor', async () => {
      role = 'developer';
      sub = 'u1';
      const res = await post({ to: 'Triaged', expectedVersion: 1 }).expect(201);
      expect(res.body.status).toBe('Triaged');
      expect(res.body.history[0]).toMatchObject({ from: 'New', to: 'Triaged', actorId: 'u1' });
    });

    it('answers 422 for a move that is not allowed', async () => {
      role = 'developer';
      sub = 'u1';
      await post({ to: 'Closed', expectedVersion: 1 }).expect(422);
    });

    it('answers 400 for an unknown status', async () => {
      role = 'developer';
      sub = 'u1';
      await post({ to: 'Done', expectedVersion: 1 }).expect(400);
    });

    it('answers 401 without a sub and changes nothing', async () => {
      role = 'developer';
      await post({ to: 'Triaged', expectedVersion: 1 }).expect(401);
      const read = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
      expect(read.body).toMatchObject({ status: 'New', version: 1, history: [] });
    });

    it('answers 409 for a stale version', async () => {
      role = 'developer';
      sub = 'u1';
      await post({ to: 'Triaged', expectedVersion: 7 }).expect(409);
    });
  });
});
