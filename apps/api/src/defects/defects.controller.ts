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
  UnauthorizedException,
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
 * Fails closed: a request with no signed-in user gets a 401. The only way past that is the explicit
 * opt-in ALLOW_UNAUTHENTICATED=true (interim/dev only, off by default; never set it in production),
 * which uses the DEFAULT_TENANT_ID tenant uuid.
 */
function tenantOf(req: AuthenticatedRequest): string {
  if (req.user) return req.user.tenantId;
  if (process.env.ALLOW_UNAUTHENTICATED !== 'true') {
    throw new UnauthorizedException('Sign in to use defects.');
  }
  const tenantId = process.env.DEFAULT_TENANT_ID;
  if (!tenantId) {
    throw new InternalServerErrorException('No tenant: there is no signed-in user and DEFAULT_TENANT_ID is not set.');
  }
  return tenantId;
}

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
    const tenantId = tenantOf(req);
    ensureEditor(req.user);
    const input = validateNewDefect(body);
    return this.repository.create(tenantId, req.user?.sub ?? 'unauthenticated', input);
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
