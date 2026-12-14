import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { Defect, Role } from './defect.types';
import { DefectsController } from './defects.controller';
import { DefectsRepository } from './defects.repository';
import { DefectsService } from './defects.service';
import { InMemoryDefectsRepository } from './in-memory-defects.repository';

const seed: Defect = {
  id: 'DEF-0141',
  title: 'Payslip PDF shows last month tax total',
  description: 'The PDF prints the October figure.',
  component: 'Web App / Payslips',
  severity: 'Major',
  priority: 'High',
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-11',
  version: 1,
};

describe('DefectsController', () => {
  let app: INestApplication;
  let role: Role | undefined;

  beforeEach(async () => {
    const repo = new InMemoryDefectsRepository();
    await repo.save(seed);
    const moduleRef = await Test.createTestingModule({
      controllers: [DefectsController],
      providers: [DefectsService, { provide: DefectsRepository, useValue: repo }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use((req: Request & { user?: { role: Role } }, _res: Response, next: NextFunction) => {
      if (role) req.user = { role };
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  it('rejects a reporter changing severity with 403', async () => {
    role = 'reporter';
    await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, severity: 'Trivial' }).expect(403);
  });

  it('lets a qa_tester change the title, bumping the version', async () => {
    role = 'qa_tester';
    const res = await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, title: 'New title' }).expect(200);
    expect(res.body.version).toBe(2);
    const got = await request(app.getHttpServer()).get('/defects/DEF-0141').expect(200);
    expect(got.body.title).toBe('New title');
  });

  it('returns the signed-in role', async () => {
    role = 'developer';
    const res = await request(app.getHttpServer()).get('/defects/me').expect(200);
    expect(res.body).toEqual({ role: 'developer' });
  });

  it('answers 401 without a user', async () => {
    role = undefined;
    await request(app.getHttpServer()).patch('/defects/DEF-0141').send({ expectedVersion: 1, title: 'x' }).expect(401);
  });
});
