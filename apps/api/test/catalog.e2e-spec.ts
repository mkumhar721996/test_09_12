import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { RequestUser } from '../src/access/request-user';

describe('Catalog (e2e)', () => {
  let app: INestApplication;
  let user: RequestUser | undefined;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    user = { role: 'manager' };
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.use((req: { user?: RequestUser }, _res: unknown, next: () => void) => {
      req.user = user;
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  it('AC7 offers a project with a component to a reporter', async () => {
    const p = (await http().post('/projects').send({ name: 'Web App' }).expect(201)).body;
    await http().post('/components').send({ projectId: p.id, name: 'Login' }).expect(201);
    user = { role: 'reporter' };
    const res = await http().get('/catalog/options').expect(200);
    expect(res.body).toEqual([
      { id: p.id, name: 'Web App', components: [{ id: expect.any(String), name: 'Login' }] },
    ]);
  });

  it('AC5 refuses a reporter write and saves nothing, and with no user answers 401', async () => {
    user = { role: 'reporter' };
    await http().post('/projects').send({ name: 'X' }).expect(403);
    user = undefined;
    await http().post('/projects').send({ name: 'X' }).expect(401);
    user = { role: 'manager' };
    expect((await http().get('/projects?includeArchived=true').expect(200)).body).toEqual([]);
  });

  it('AC15 still returns an archived component', async () => {
    const p = (await http().post('/projects').send({ name: 'Payroll Worker' }).expect(201)).body;
    const c = (await http().post('/components').send({ projectId: p.id, name: 'Legacy export' }).expect(201)).body;
    await http().post(`/components/${c.id}/archive`).expect(201);
    user = { role: 'reporter' };
    expect((await http().get('/catalog/options').expect(200)).body).toEqual([]);
    const res = await http().get(`/components/${c.id}`).expect(200);
    expect(res.body).toMatchObject({ name: 'Legacy export', projectName: 'Payroll Worker', archived: true });
  });

  it('AC16 has no delete route', async () => {
    const p = (await http().post('/projects').send({ name: 'Payments' }).expect(201)).body;
    const c = (await http().post('/components').send({ projectId: p.id, name: 'Login' }).expect(201)).body;
    await http().delete(`/projects/${p.id}`).expect(404);
    await http().delete(`/components/${c.id}`).expect(404);
  });
});
