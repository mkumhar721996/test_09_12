import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { AllowedRoles } from '../auth/allowed-roles.decorator';
import { AuthenticatedRequest, AuthUser } from '../auth/auth-user';
import { validateNewDefect } from './create-defect';
import { DEFECT_REPOSITORY } from './defect.repository';
import { Defect, DefectRepository } from './defect.types';
import { PROJECT_CATALOGUE, ProjectCatalogue } from './project-catalogue';

const EDITOR_ROLES = ['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'];

export interface DefectOptions {
  projects: { name: string; components: string[] }[];
}

/**
 * The tenant is the signed-in user's. Until the auth story sets `req.user`, the tenant comes from
 * the DEFAULT_TENANT_ID setting (a tenant uuid, required in that case).
 */
function tenantOf(req: AuthenticatedRequest): string {
  const tenantId = req.user?.tenantId ?? process.env.DEFAULT_TENANT_ID;
  if (!tenantId) {
    throw new InternalServerErrorException('No tenant: there is no signed-in user and DEFAULT_TENANT_ID is not set.');
  }
  return tenantId;
}

/** Roles are enforced as soon as a user is present; without one the request proceeds (interim). */
function ensureEditor(user: AuthUser | undefined): void {
  if (user && !user.roles.some((role) => EDITOR_ROLES.includes(role))) {
    throw new ForbiddenException('Your role cannot report defects.');
  }
}

@Controller('defects')
export class DefectsController {
  constructor(
    @Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository,
    @Inject(PROJECT_CATALOGUE) private readonly catalogue: ProjectCatalogue,
  ) {}

  @Post()
  @AllowedRoles(...EDITOR_ROLES)
  async create(@Req() req: AuthenticatedRequest, @Body() body: unknown): Promise<Defect> {
    ensureEditor(req.user);
    const input = validateNewDefect(body);
    return this.repository.create(tenantOf(req), req.user?.sub ?? 'unauthenticated', input);
  }

  // Declared before ':id' so "options" is not read as a defect id.
  @Get('options')
  async options(@Req() req: AuthenticatedRequest): Promise<DefectOptions> {
    const grouped = new Map<string, string[]>();
    for (const { project, component } of await this.catalogue.list(tenantOf(req))) {
      grouped.set(project, [...(grouped.get(project) ?? []), component]);
    }
    return { projects: [...grouped].map(([name, components]) => ({ name, components })) };
  }

  @Get(':id')
  async findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string): Promise<Defect> {
    const defect = await this.repository.findById(tenantOf(req), id);
    if (!defect) throw new NotFoundException('Defect not found');
    return defect;
  }
}
