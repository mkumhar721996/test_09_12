import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { MB } from './attachment-rules';
import { AttachmentsController } from './attachments.controller';
import { ATTACHMENTS_REPOSITORY } from './attachments.repository';
import { AttachmentsService } from './attachments.service';
import { InMemoryAttachmentsRepository } from './in-memory-attachments.repository';
import { RolesGuard } from '../auth/roles.guard';

const defectId = '11111111-1111-1111-1111-111111111111';
const url = `/defects/${defectId}/attachments`;
const tenantId = 'tenant-a';

function asRole(role: string, tenant = tenantId) {
  return JSON.stringify({ sub: 'Amara Okafor', tenantId: tenant, roles: [role] });
}

describe('AttachmentsController', () => {
  let app: INestApplication;
  let repo: InMemoryAttachmentsRepository;

  beforeEach(async () => {
    repo = new InMemoryAttachmentsRepository();
    const mod = await Test.createTestingModule({
      controllers: [AttachmentsController],
      providers: [AttachmentsService, RolesGuard, { provide: ATTACHMENTS_REPOSITORY, useValue: repo }],
    }).compile();
    app = mod.createNestApplication();
    // Stands in for the auth story's validated-JWT middleware.
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const header = req.header('x-test-user');
      if (header) (req as Request & { user?: unknown }).user = JSON.parse(header);
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  const upload = (role: string, ...files: [string, Buffer][]) => {
    const req = request(app.getHttpServer()).post(url).set('x-test-user', asRole(role));
    files.forEach(([name, buf]) => req.attach('files', buf, name));
    return req;
  };

  it.each(['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'])(
    'lets a %s attach a file that is then listed on a fresh read (AC 1, 2)',
    async (role) => {
      const res = await upload(role, ['notes.txt', Buffer.from('hello')]).expect(201);
      expect(res.body.attached[0]).toMatchObject({ fileName: 'notes.txt', sizeBytes: 5 });
      expect(res.body.attached[0].content).toBeUndefined();

      const list = await request(app.getHttpServer()).get(url).set('x-test-user', asRole(role)).expect(200);
      expect(list.body.items.map((i: { fileName: string }) => i.fileName)).toContain('notes.txt');
      expect(list.body.usedBytes).toBe(5);
      expect(list.body.limitBytes).toBe(50 * MB);
    },
  );

  it('removes an attachment (AC 3)', async () => {
    const up = await upload('Developer', ['a.log', Buffer.from('abc')]).expect(201);
    const id = up.body.attached[0].id;
    await request(app.getHttpServer()).delete(`${url}/${id}`).set('x-test-user', asRole('Developer')).expect(204);
    const list = await request(app.getHttpServer()).get(url).set('x-test-user', asRole('Developer')).expect(200);
    expect(list.body.items).toEqual([]);
    expect(list.body.usedBytes).toBe(0);
  });

  it('keeps the PNG and reports the file type that is not allowed (AC 4, 9)', async () => {
    const res = await upload('Reporter', ['a.png', Buffer.from('png')], ['b.exe', Buffer.from('x')]).expect(201);
    expect(res.body.attached.map((a: { fileName: string }) => a.fileName)).toEqual(['a.png']);
    expect(res.body.rejected).toEqual([
      expect.objectContaining({ fileName: 'b.exe', reason: 'type', message: expect.stringContaining('Only images and documents') }),
    ]);
  });

  it('keeps the PNG and reports a 10.5 MB PDF as over the per-file limit (AC 10)', async () => {
    const res = await upload(
      'Reporter',
      ['a.png', Buffer.from('png')],
      ['big.pdf', Buffer.alloc(Math.round(10.5 * MB))],
    ).expect(201);
    expect(res.body.attached).toHaveLength(1);
    expect(res.body.rejected[0]).toMatchObject({ fileName: 'big.pdf', reason: 'size' });
    expect(res.body.rejected[0].message).toContain('the limit is 10 MB per file');
  });

  it('reports an empty file as rejected instead of failing the request', async () => {
    const res = await upload('Reporter', ['empty.txt', Buffer.alloc(0)], ['ok.txt', Buffer.from('hi')]).expect(201);
    expect(res.body.attached.map((a: { fileName: string }) => a.fileName)).toEqual(['ok.txt']);
    expect(res.body.rejected[0].message).toContain('empty');
  });

  it('refuses a request carrying more files than the per-request cap', async () => {
    const files = Array.from({ length: 6 }, (_, i): [string, Buffer] => [`f${i}.txt`, Buffer.from('x')]);
    await upload('Reporter', ...files).expect(400);
  });

  it('accepts a PDF of exactly 10 MB (AC 5)', async () => {
    const res = await upload('Reporter', ['ten.pdf', Buffer.alloc(10 * MB)]).expect(201);
    expect(res.body.attached).toHaveLength(1);
  });

  it('attaches to a defect id that is not a UUID and returns the content type', async () => {
    const res = await request(app.getHttpServer())
      .post('/defects/DEF-1/attachments')
      .set('x-test-user', asRole('Reporter'))
      .attach('files', Buffer.alloc(10 * MB), 'release-checklist.pdf')
      .expect(201);
    expect(res.body.attached).toHaveLength(1);
    expect(res.body.attached[0].contentType).toBe('application/pdf');
  });

  it('attaches nothing for a file over 10 MB or of another type', async () => {
    const res = await upload('Reporter', ['big.png', Buffer.alloc(10 * MB + 1)], ['setup.exe', Buffer.from('x')]).expect(201);
    expect(res.body.attached).toEqual([]);
    expect(res.body.rejected.map((r: { reason: string }) => r.reason)).toEqual(['size', 'type']);
    expect(await repo.list(tenantId, defectId)).toEqual([]);
  });

  it.each(['Viewer', 'Payroll Clerk'])('forbids %s from attaching and removing (AC 11, 12)', async (role) => {
    const seeded = await repo.insertMany(tenantId, defectId, 'x', [
      { fileName: 'a.txt', contentType: 'text/plain', content: Buffer.from('a') },
    ], () => [0]);
    const insert = jest.spyOn(repo, 'insertMany');
    const remove = jest.spyOn(repo, 'remove');

    await upload(role, ['b.txt', Buffer.from('b')]).expect(403);
    await request(app.getHttpServer())
      .delete(`${url}/${seeded.attached[0].id}`)
      .set('x-test-user', asRole(role))
      .expect(403);

    expect(insert).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(await repo.list(tenantId, defectId)).toHaveLength(1);
    await request(app.getHttpServer()).get(url).set('x-test-user', asRole(role)).expect(200);
  });

  it('rejects a request without a signed-in user', async () => {
    await request(app.getHttpServer()).get(url).expect(401);
  });

  it('does not show one tenant the attachments of another', async () => {
    await upload('Reporter', ['a.txt', Buffer.from('a')]).expect(201);
    const res = await request(app.getHttpServer()).get(url).set('x-test-user', asRole('Reporter', 'tenant-b'));
    expect(res.body.items).toEqual([]);
  });

  it('answers 404 when removing an attachment that does not exist', async () => {
    await request(app.getHttpServer())
      .delete(`${url}/22222222-2222-2222-2222-222222222222`)
      .set('x-test-user', asRole('Reporter'))
      .expect(404);
  });
});
