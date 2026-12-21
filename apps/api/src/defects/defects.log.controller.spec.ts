import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { MB } from '../attachments/attachment-rules';
import { ATTACHMENTS_REPOSITORY } from '../attachments/attachments.repository';
import { AttachmentsService } from '../attachments/attachments.service';
import { InMemoryAttachmentsRepository } from '../attachments/in-memory-attachments.repository';
import { RolesGuard } from '../auth/roles.guard';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
import { PROJECTS_DIRECTORY } from './projects-directory';

const user = (role: string, sub = 'u1') => JSON.stringify({ sub, name: 'Priya Kowalski', tenantId: 't1', roles: [role] });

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
        AttachmentsService,
        RolesGuard,
        { provide: DEFECT_REPOSITORY, useValue: repo },
        {
          provide: PROJECTS_DIRECTORY,
          useValue: new InMemoryProjectsDirectory([
            { id: 'checkout', name: 'Checkout web', components: ['Cart'], members: ['u1'] },
            { id: 'pay', name: 'Payments', components: ['Ledger'], members: ['u2'] },
          ]),
        },
        { provide: ATTACHMENTS_REPOSITORY, useValue: new InMemoryAttachmentsRepository() },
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

  const post = (role: string, body: Record<string, string> = fields) =>
    request(app.getHttpServer()).post('/defects').set('x-test-user', user(role)).field(body);

  it.each(['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'])('AC1: a %s logs a defect', async (role) => {
    const res = await post(role).expect(201);
    expect(res.body).toMatchObject({ title: 'Cart total wrong', severity: null, priority: null });
  });

  it('answers 401 with no user', async () => {
    await request(app.getHttpServer()).post('/defects').field(fields).expect(401);
  });

  it('AC2: a non-member gets 403', async () => {
    await post('Reporter', { ...fields, projectId: 'pay', component: 'Ledger' }).expect(403);
  });

  it('AC3: a blank title gets 400', async () => {
    await post('Reporter', { ...fields, title: '' }).expect(400);
  });

  it('AC6: the reporter is the signed-in user, not the body', async () => {
    const res = await post('Reporter', { ...fields, reporter: 'Someone else' }).expect(201);
    expect(res.body.reporter).toBe('Priya Kowalski');
  });

  it('AC7: severity and priority are unset when read back', async () => {
    const created = await post('Reporter').expect(201);
    const read = await request(app.getHttpServer()).get(`/defects/${created.body.id}`).expect(200);
    expect(read.body).toMatchObject({ severity: null, priority: null });
  });

  it('AC8: an oversize file gets 422 naming it, and nothing is logged', async () => {
    const res = await post('Reporter').attach('files', Buffer.alloc(10 * MB + 1), 'big.pdf').expect(422);
    expect(res.body.files[0].fileName).toBe('big.pdf');
    expect(await repo.list()).toHaveLength(0);
  });

  it('AC10: a retry with the same request id after a refused file logs one defect', async () => {
    await post('Reporter').attach('files', Buffer.from('x'), 'x.exe').expect(422);
    await post('Reporter').attach('files', Buffer.from('x'), 'x.png').expect(201);
    expect(await repo.list()).toHaveLength(1);
  });

  it('a repeated submit answers 200 with the same defect', async () => {
    const a = await post('Reporter').expect(201);
    const b = await post('Reporter').expect(200);
    expect(b.body.id).toBe(a.body.id);
  });

  it('AC14: six files get 422', async () => {
    const req = post('Reporter');
    for (let i = 0; i < 6; i++) req.attach('files', Buffer.from('x'), `f${i}.png`);
    await req.expect(422);
  });

  it('AC11: the list is newest first and GET log-options is not read as an id', async () => {
    await post('Reporter').expect(201);
    await post('Reporter', { ...fields, title: 'Second', clientRequestId: 'req-2' }).expect(201);
    const list = await request(app.getHttpServer()).get('/defects').set('x-test-user', user('Reporter')).expect(200);
    expect(list.body.map((d: { title: string }) => d.title)).toEqual(['Second', 'Cart total wrong']);
    const options = await request(app.getHttpServer())
      .get('/defects/log-options')
      .set('x-test-user', user('Reporter'))
      .expect(200);
    expect(options.body.reporter).toBe('Priya Kowalski');
  });
});
