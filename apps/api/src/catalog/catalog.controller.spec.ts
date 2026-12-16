import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { RequestUser } from '../access/request-user';
import { CatalogModule } from './catalog.module';
import { CatalogService } from './catalog.service';

describe('CatalogController', () => {
  let app: INestApplication;
  let svc: CatalogService;
  let user: RequestUser | undefined;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    user = { role: 'manager' };
    const mod = await Test.createTestingModule({ imports: [CatalogModule] }).compile();
    app = mod.createNestApplication();
    app.use((req: { user?: RequestUser }, _res: unknown, next: () => void) => {
      req.user = user;
      next();
    });
    await app.init();
    svc = app.get(CatalogService);
  });

  afterEach(() => app.close());

  const writes = (projectId: string, componentId: string) => [
    ['post', '/projects', { name: 'X' }],
    ['patch', `/projects/${projectId}`, { name: 'X' }],
    ['post', `/projects/${projectId}/archive`, {}],
    ['post', `/projects/${projectId}/restore`, {}],
    ['post', '/components', { projectId, name: 'X' }],
    ['patch', `/components/${componentId}`, { projectId, name: 'X' }],
    ['post', `/components/${componentId}/archive`, {}],
    ['post', `/components/${componentId}/restore`, {}],
  ] as const;

  it.each(['reporter', 'developer', 'qa_tester'])('AC5 refuses every write from a %s and saves nothing', async (role) => {
    const p = svc.addProject('Keep');
    const c = svc.addComponent(p.id, 'Keep it');
    user = { role };
    for (const [method, url, body] of writes(p.id, c.id)) {
      await http()[method](url).send(body).expect(403);
    }
    expect(svc.listProjects(true).map((x) => x.name)).toEqual(['Keep']);
    expect(svc.listProjects(true)[0].components.map((x) => x.name)).toEqual(['Keep it']);
    expect(svc.listProjects(true)[0].archived).toBe(false);
    expect(svc.getComponent(c.id).archived).toBe(false);
  });

  it('AC5 answers 401 when there is no user', async () => {
    user = undefined;
    await http().post('/projects').send({ name: 'X' }).expect(401);
    expect(svc.listProjects(true)).toHaveLength(0);
  });

  it.each(['manager', 'admin'])('lets a %s add and change projects and components', async (role) => {
    user = { role };
    const p = (await http().post('/projects').send({ name: 'Payments' }).expect(201)).body;
    await http().patch(`/projects/${p.id}`).send({ name: 'Billing' }).expect(200);
    const c = (await http().post('/components').send({ projectId: p.id, name: 'Login' }).expect(201)).body;
    await http().patch(`/components/${c.id}`).send({ projectId: p.id, name: 'Sign in' }).expect(200);
    await http().post(`/components/${c.id}/archive`).expect(201);
    await http().post(`/projects/${p.id}/archive`).expect(201);
    await http().post(`/projects/${p.id}/restore`).expect(201);
    expect(svc.getComponent(c.id)).toMatchObject({ name: 'Sign in', archived: true, projectName: 'Billing' });
  });

  it('AC6 answers 400 for a component without a project', async () => {
    const res = await http().post('/components').send({ name: 'Login' }).expect(400);
    expect(res.body.errors.projectId).toBeDefined();
    expect(svc.listProjects(true)).toHaveLength(0);
  });

  it('AC8 answers 400 for an empty project name', async () => {
    const res = await http().post('/projects').send({ name: '' }).expect(400);
    expect(res.body.errors.name).toBeDefined();
    await http().post('/projects').send({}).expect(400);
    expect(svc.listProjects(true)).toHaveLength(0);
  });

  it('AC9 answers 400 for an empty component name', async () => {
    const p = svc.addProject('Web App');
    await http().post('/components').send({ projectId: p.id, name: '  ' }).expect(400);
    expect(svc.listProjects(true)[0].components).toHaveLength(0);
  });

  it('answers 409 for duplicate names', async () => {
    const p = svc.addProject('Payments');
    svc.addComponent(p.id, 'Login');
    await http().post('/projects').send({ name: 'payments' }).expect(409);
    await http().post('/components').send({ projectId: p.id, name: 'LOGIN' }).expect(409);
  });

  it('AC14 only honours includeArchived for a manager or admin', async () => {
    const p = svc.addProject('Old');
    svc.setProjectArchived(p.id, true);
    user = { role: 'reporter' };
    expect((await http().get('/projects?includeArchived=true').expect(200)).body).toEqual([]);
    expect((await http().get('/catalog/options').expect(200)).body).toEqual([]);
    user = { role: 'admin' };
    expect((await http().get('/projects?includeArchived=true').expect(200)).body).toHaveLength(1);
    expect((await http().get('/projects').expect(200)).body).toHaveLength(0);
    user = undefined;
    await http().get('/projects').expect(401);
  });

  it('AC15 returns an archived component by id', async () => {
    const p = svc.addProject('Payroll Worker');
    const c = svc.addComponent(p.id, 'Legacy export');
    svc.setComponentArchived(c.id, true);
    user = { role: 'reporter' };
    const res = await http().get(`/components/${c.id}`).expect(200);
    expect(res.body).toMatchObject({ projectName: 'Payroll Worker', archived: true });
    await http().get('/components/missing').expect(404);
  });

  it('AC16 has no delete route', async () => {
    const p = svc.addProject('Payments');
    const c = svc.addComponent(p.id, 'Login');
    await http().delete(`/projects/${p.id}`).expect(404);
    await http().delete(`/components/${c.id}`).expect(404);
    expect(svc.listProjects(true)[0].components).toHaveLength(1);
  });
});
