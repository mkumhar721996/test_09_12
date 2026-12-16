import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { DefectsRepository } from './defects.repository';
import { InMemoryDefectsRepository } from './in-memory-defects.repository';
import { Defect } from './defect.types';

const seed: Defect[] = [
  {
    id: 'DEF-0141',
    title: 'Old title',
    description: 'Body',
    component: 'Web App / Payslips',
    severity: 'Major',
    priority: 'High',
    reporter: 'Amara Okafor',
    reportedAt: '2026-12-11',
    version: 1,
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
        { provide: DefectsRepository, useValue: new InMemoryDefectsRepository(seed) },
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

  it('rejects a request with no user', async () => {
    await request(app.getHttpServer()).get('/defects/DEF-0141').expect(401);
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
