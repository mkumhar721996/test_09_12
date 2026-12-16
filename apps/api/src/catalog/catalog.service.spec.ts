import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { InMemoryCatalogRepository } from './in-memory-catalog.repository';

const errorsOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as BadRequestException).getResponse() as { errors: Record<string, string> };
  }
  throw new Error('did not throw');
};

describe('CatalogService', () => {
  let svc: CatalogService;

  beforeEach(() => {
    svc = new CatalogService(new InMemoryCatalogRepository());
  });

  it('AC1 lists an added project', () => {
    svc.addProject('Payments');
    expect(svc.listProjects(false).map((x) => x.name)).toContain('Payments');
  });

  it('AC2 lists a component under its project', () => {
    const p = svc.addProject('Web App');
    svc.addComponent(p.id, 'Login');
    expect(svc.listProjects(false).find((x) => x.id === p.id)!.components.map((c) => c.name)).toEqual(['Login']);
  });

  it('AC3 renames a project', () => {
    const p = svc.addProject('Payments');
    svc.renameProject(p.id, 'Billing');
    expect(svc.listProjects(false)[0].name).toBe('Billing');
  });

  it('AC3 allows keeping the same name on rename (excludes itself)', () => {
    const p = svc.addProject('Payments');
    expect(svc.renameProject(p.id, ' payments ').name).toBe('payments');
  });

  it('AC4 renames a component', () => {
    const p = svc.addProject('Web App');
    const c = svc.addComponent(p.id, 'Login');
    svc.updateComponent(c.id, { name: 'Sign in', projectId: p.id });
    expect(svc.getComponent(c.id).name).toBe('Sign in');
  });

  it('AC6 refuses a component without a project', () => {
    expect(() => svc.addComponent('', 'Login')).toThrow(BadRequestException);
    expect(errorsOf(() => svc.addComponent('', 'Login')).errors.projectId).toBeDefined();
    expect(() => svc.addComponent('missing', 'Login')).toThrow(BadRequestException);
  });

  it('AC8 refuses an empty project name', () => {
    expect(() => svc.addProject('   ')).toThrow(BadRequestException);
    expect(svc.listProjects(false)).toHaveLength(0);
  });

  it('AC9 refuses an empty component name', () => {
    const p = svc.addProject('Web App');
    expect(() => svc.addComponent(p.id, '')).toThrow(BadRequestException);
    expect(svc.listProjects(false)[0].components).toHaveLength(0);
  });

  it('AC10 refuses a duplicate component name in the same project', () => {
    const p = svc.addProject('Web App');
    svc.addComponent(p.id, 'Login');
    expect(() => svc.addComponent(p.id, ' login ')).toThrow(ConflictException);
    expect(svc.listProjects(false)[0].components).toHaveLength(1);
  });

  it('AC11 allows the same component name in another project', () => {
    const a = svc.addProject('A');
    const b = svc.addProject('B');
    svc.addComponent(a.id, 'Login');
    expect(svc.addComponent(b.id, 'Login').projectId).toBe(b.id);
  });

  it('AC12 moves a component to another project, refusing a clash', () => {
    const a = svc.addProject('A');
    const b = svc.addProject('B');
    const c = svc.addComponent(a.id, 'Login');
    svc.updateComponent(c.id, { name: 'Login', projectId: b.id });
    expect(svc.listProjects(false).find((x) => x.id === b.id)!.components.map((x) => x.name)).toContain('Login');

    const d = svc.addComponent(a.id, 'Login');
    expect(() => svc.updateComponent(d.id, { name: 'Login', projectId: b.id })).toThrow(ConflictException);
  });

  it('AC13 no longer lists a moved component under the old project', () => {
    const a = svc.addProject('A');
    const b = svc.addProject('B');
    const c = svc.addComponent(a.id, 'Login');
    svc.updateComponent(c.id, { name: 'Login', projectId: b.id });
    expect(svc.listProjects(false).find((x) => x.id === a.id)!.components).toHaveLength(0);
  });

  it('AC14 hides archived projects and components from options', () => {
    const p = svc.addProject('Payroll');
    const c = svc.addComponent(p.id, 'Export');
    svc.addComponent(p.id, 'Runs');
    svc.setComponentArchived(c.id, true);
    expect(svc.listActiveOptions()[0].components.map((x) => x.name)).toEqual(['Runs']);
    expect(svc.listProjects(false)[0].components.map((x) => x.name)).toEqual(['Runs']);
    expect(svc.listProjects(true)[0].components).toHaveLength(2);

    svc.setProjectArchived(p.id, true);
    expect(svc.listActiveOptions()).toEqual([]);
    expect(svc.listProjects(false)).toEqual([]);
    expect(svc.listProjects(true)[0].components.find((x) => x.name === 'Runs')!.archived).toBe(false);
  });

  it('AC14 hides a lone archived component and a project without components', () => {
    const p = svc.addProject('Payroll');
    expect(svc.listActiveOptions()).toEqual([]);
    const c = svc.addComponent(p.id, 'Export');
    svc.setComponentArchived(c.id, true);
    expect(svc.listActiveOptions()).toEqual([]);
  });

  it('AC14 restoring a component restores its archived project', () => {
    const p = svc.addProject('Payroll');
    const c = svc.addComponent(p.id, 'Export');
    svc.setComponentArchived(c.id, true);
    svc.setProjectArchived(p.id, true);
    svc.setComponentArchived(c.id, false);
    expect(svc.listActiveOptions()).toEqual([
      { id: p.id, name: 'Payroll', components: [{ id: c.id, name: 'Export' }] },
    ]);
  });

  it('AC15 still returns an archived component with its project name', () => {
    const p = svc.addProject('Payroll Worker');
    const c = svc.addComponent(p.id, 'Legacy export');
    svc.setComponentArchived(c.id, true);
    expect(svc.getComponent(c.id)).toMatchObject({
      name: 'Legacy export',
      projectName: 'Payroll Worker',
      archived: true,
    });
    expect(() => svc.getComponent('nope')).toThrow(NotFoundException);
  });

  it('AC16 offers no delete operation', () => {
    expect((svc as unknown as Record<string, unknown>).deleteProject).toBeUndefined();
    expect((svc as unknown as Record<string, unknown>).deleteComponent).toBeUndefined();
  });

  it('AC17 refuses a duplicate project name', () => {
    svc.addProject('Payments');
    expect(() => svc.addProject('payments ')).toThrow(ConflictException);
    expect(svc.listProjects(false)).toHaveLength(1);
  });

  it('AC17 refuses renaming onto another project name', () => {
    svc.addProject('Payments');
    const b = svc.addProject('Billing');
    expect(() => svc.renameProject(b.id, 'PAYMENTS')).toThrow(ConflictException);
  });

  it('AC18 allows a different project name', () => {
    svc.addProject('Payments');
    expect(svc.addProject('Billing').name).toBe('Billing');
  });

  it('rejects names over 80 characters', () => {
    expect(() => svc.addProject('x'.repeat(81))).toThrow(BadRequestException);
  });
});
