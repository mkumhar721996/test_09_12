import { BadRequestException, ForbiddenException, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/auth-user';
import { DefectsController } from './defects.controller';
import { Defect, DefectRepository } from './defect.types';
import { ProjectCatalogue } from './project-catalogue';

const defect: Defect = {
  id: 'DEF-1',
  title: 'Login fails',
  description: 'Cannot log in',
  severity: null,
  priority: 'High',
  project: 'Payroll',
  component: null,
  attachments: [{ id: 'A1', fileName: 'trace.log', contentType: 'text/plain', sizeBytes: 12 }],
};

const user = { sub: 'user-1', tenantId: 'tenant-1', roles: ['Reporter'] };
const withUser = (u = user): AuthenticatedRequest => ({ user: u });
const body = { title: 't', description: 'd', project: 'P', component: 'C', severity: 'Major', priority: 'High' };

describe('DefectsController', () => {
  const repo = { findById: jest.fn(), create: jest.fn() } as jest.Mocked<DefectRepository>;
  const catalogue = { list: jest.fn() } as jest.Mocked<ProjectCatalogue>;
  const controller = new DefectsController(repo, catalogue);
  const originalTenant = process.env.DEFAULT_TENANT_ID;

  beforeEach(() => {
    delete process.env.ALLOW_UNAUTHENTICATED;
  });

  afterEach(() => {
    delete process.env.ALLOW_UNAUTHENTICATED;
    jest.resetAllMocks();
    if (originalTenant === undefined) delete process.env.DEFAULT_TENANT_ID;
    else process.env.DEFAULT_TENANT_ID = originalTenant;
  });

  it('returns the defect with its attachments for the request tenant', async () => {
    repo.findById.mockResolvedValue(defect);
    await expect(controller.findOne(withUser(), 'DEF-1')).resolves.toEqual(defect);
    expect(repo.findById).toHaveBeenCalledWith('tenant-1', 'DEF-1');
  });

  it('throws not found when the defect does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(controller.findOne(withUser(), 'NOPE')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects every route with 401 when no user is present and anonymous access is not enabled', async () => {
    process.env.DEFAULT_TENANT_ID = 'tenant-env';
    await expect(controller.findOne({}, 'DEF-1')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.create({}, body)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.options({})).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.findById).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
    expect(catalogue.list).not.toHaveBeenCalled();
  });

  it('stays closed when ALLOW_UNAUTHENTICATED is anything but "true"', async () => {
    process.env.ALLOW_UNAUTHENTICATED = '1';
    await expect(controller.findOne({}, 'DEF-1')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('reads the defect with the default tenant when anonymous access is explicitly enabled', async () => {
    process.env.ALLOW_UNAUTHENTICATED = 'true';
    process.env.DEFAULT_TENANT_ID = 'tenant-env';
    repo.findById.mockResolvedValue(defect);
    await controller.findOne({}, 'DEF-1');
    expect(repo.findById).toHaveBeenCalledWith('tenant-env', 'DEF-1');
  });

  it('fails clearly when anonymous access is enabled but there is no default tenant', async () => {
    process.env.ALLOW_UNAUTHENTICATED = 'true';
    delete process.env.DEFAULT_TENANT_ID;
    await expect(controller.findOne({}, 'DEF-1')).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('creates a defect with severity and priority (AC1, AC6, AC9)', async () => {
    repo.create.mockResolvedValue(defect);
    await expect(controller.create(withUser(), body)).resolves.toEqual(defect);
    expect(repo.create).toHaveBeenCalledWith(
      'tenant-1',
      'user-1',
      expect.objectContaining({ severity: 'Major', priority: 'High' }),
    );
  });

  it('creates without a user, when anonymous access is enabled, using the default tenant (AC1)', async () => {
    process.env.ALLOW_UNAUTHENTICATED = 'true';
    process.env.DEFAULT_TENANT_ID = 'tenant-env';
    repo.create.mockResolvedValue(defect);
    await controller.create({}, body);
    expect(repo.create).toHaveBeenCalledWith('tenant-env', 'unauthenticated', expect.anything());
  });

  it('refuses a user without an editor role', async () => {
    const viewer = { sub: 'u', tenantId: 't', roles: ['Viewer'] };
    await expect(controller.create(withUser(viewer), body)).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('does not store an invalid defect (AC2)', async () => {
    await expect(controller.create(withUser(), { ...body, title: '' })).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('lists project options grouped by project', async () => {
    catalogue.list.mockResolvedValue([
      { project: 'A', component: 'a1' },
      { project: 'A', component: 'a2' },
      { project: 'B', component: 'b1' },
    ]);
    await expect(controller.options(withUser())).resolves.toEqual({
      projects: [
        { name: 'A', components: ['a1', 'a2'] },
        { name: 'B', components: ['b1'] },
      ],
    });
    expect(catalogue.list).toHaveBeenCalledWith('tenant-1');
  });
});
