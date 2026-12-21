import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { MB } from '../attachments/attachment-rules';
import { ATTACHMENTS_REPOSITORY } from '../attachments/attachments.repository';
import { AttachmentsService } from '../attachments/attachments.service';
import { InMemoryAttachmentsRepository } from '../attachments/in-memory-attachments.repository';
import { RolesGuard } from '../auth/roles.guard';
import { DefectAccess } from './defect-access';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
import { PROJECTS_DIRECTORY } from './projects-directory';

const asUser = (role: string, sub = 'priya') =>
  JSON.stringify({ sub, tenantId: 't1', roles: [role], name: 'Priya Kowalski' });

const fields = {
  title: 'Cart total wrong',
  description: 'The total ignores the discount.',
  projectId: 'checkout',
  component: 'Cart',
  clientRequestId: 'req-1',
};

describe('DefectsController POST /defects', () => {
  let app: INestApplication;
  let repo: InMemoryDefectRepository;

  beforeEach(async () => {
    repo = new InMemoryDefectRepository();
    const mod = await Test.createTestingModule({
      controllers: [DefectsController],
      providers: [
        DefectsService,
        DefectAccess,
        AttachmentsService,
        RolesGuard,
        { provide: DEFECT_REPOSITORY, useValue: repo },
        { provide: ATTACHMENTS_REPOSITORY, useValue: new InMemoryAttachmentsRepository() },
        {
          provide: PROJECTS_DIRECTORY,
          useValue: new InMemoryProjectsDirectory([
            { id: 'checkout', name: 'Checkout web', components: ['Cart'], members: ['priya'] },
            { id: 'pay', name: 'Payments', components: ['Ledger'], members: ['x'] },
          ]),
        },
      ],
    }).compile();
    app = mod.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const header = req.header('x-test-user');
      if (header) (req as Request & { user?: unknown }).user = JSON.parse(header);
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  const post = (body: Record<string, string>, role = 'Reporter') => {
    const req = request(app.getHttpServer()).post('/defects').set('x-test-user', asUser(role));
    for (const [k, v] of Object.entries(body)) req.field(k, v);
    return req;
  };

  it.each(['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'])('AC1: a %s logs a defect', async (role) => {
    const res = await post(fields, role).expect(201);
    expect(res.body).toMatchObject({ reporter: 'Priya Kowalski', severity: null, priority: null });
  });

  it('AC6: a reporter in the body is ignored; AC7: details have no ratings', async () => {
    const res = await post({ ...fields, reporter: 'Someone else' }).expect(201);
    expect(res.body.reporter).toBe('Priya Kowalski');
    const detail = await request(app.getHttpServer())
      .get(`/defects/${res.body.id}`)
      .set('x-test-user', asUser('Reporter'))
      .expect(200);
    expect(detail.body).toMatchObject({ severity: null, priority: null });
  });

  it('AC2: a non-member gets 403', async () => {
    await post({ ...fields, projectId: 'pay', component: 'Ledger' }).expect(403);
  });

  it('AC3: a missing title gets 400', async () => {
    await post({ ...fields, title: '' }).expect(400);
    expect(await repo.list()).toHaveLength(0);
  });

  it('answers 401 with no user', async () => {
    await request(app.getHttpServer()).post('/defects').field('title', 'x').expect(401);
  });

  it('AC8: a too-large file gets 422 naming it', async () => {
    const req = post(fields).attach('files', Buffer.alloc(10 * MB + 1, 1), 'big.pdf');
    const res = await req.expect(422);
    expect(res.body.files[0].fileName).toBe('big.pdf');
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC14: a sixth file gets 422 with a message, not a multer error', async () => {
    const req = post(fields);
    for (let i = 0; i < 6; i++) req.attach('files', Buffer.from('x'), `f${i}.txt`);
    const res = await req.expect(422);
    expect(res.body.code).toBe('attachment_failed');
  });

  it('AC10: a resubmit with the same request id returns 200 and the same defect', async () => {
    const first = await post(fields).expect(201);
    const second = await post(fields).expect(200);
    expect(second.body.id).toBe(first.body.id);
  });

  it('AC11: lists newest first and serves log options before :id', async () => {
    await post(fields).expect(201);
    await post({ ...fields, title: 'Second', clientRequestId: 'req-2' }).expect(201);
    const list = await request(app.getHttpServer()).get('/defects').set('x-test-user', asUser('Reporter')).expect(200);
    expect(list.body.map((d: { title: string }) => d.title)).toEqual(['Second', 'Cart total wrong']);
    const opts = await request(app.getHttpServer())
      .get('/defects/log-options')
      .set('x-test-user', asUser('Reporter'))
      .expect(200);
    expect(opts.body.reporter).toBe('Priya Kowalski');
    expect(opts.body.projects).toHaveLength(2);
  });

  describe('access by defect id', () => {
    const asTester = (sub: string, tenantId = 't1') => JSON.stringify({ sub, tenantId, roles: ['QA/Tester'] });
    const patchBody = { expectedVersion: 1, title: 'Edited' };
    let id: string;

    beforeEach(async () => {
      id = (await post(fields).expect(201)).body.id;
    });

    it('lets a project member read the defect', async () => {
      await request(app.getHttpServer()).get(`/defects/${id}`).set('x-test-user', asUser('Reporter')).expect(200);
    });

    it('answers 404 to a non-member reading the defect', async () => {
      await request(app.getHttpServer()).get(`/defects/${id}`).set('x-test-user', asTester('outsider')).expect(404);
    });

    it('answers 404 to a caller with no user', async () => {
      await request(app.getHttpServer()).get(`/defects/${id}`).expect(404);
    });

    it('answers 404 to a non-member editing the defect, and leaves it unchanged', async () => {
      await request(app.getHttpServer())
        .patch(`/defects/${id}`)
        .set('x-test-user', JSON.stringify({ sub: 'outsider', tenantId: 't1', roles: [], role: 'qa_tester' }))
        .send(patchBody)
        .expect(404);
      expect((await repo.findById(id))?.title).toBe('Cart total wrong');
    });

    it('lets a project member edit the defect', async () => {
      await request(app.getHttpServer())
        .patch(`/defects/${id}`)
        .set('x-test-user', JSON.stringify({ sub: 'priya', tenantId: 't1', roles: [], role: 'qa_tester' }))
        .send(patchBody)
        .expect(200);
    });
  });
});
