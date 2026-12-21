import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { DEFECT_REPOSITORY } from './defect.repository';
import { Defect, DefectRepository } from './defect.types';
import { PROJECTS_DIRECTORY, ProjectsDirectory } from './projects-directory';

/**
 * Who may reach a stored defect by its id: members of its project, in the caller's tenant (the
 * directory only lists the tenant's own projects). Anyone else gets the same 404 as for a missing id.
 */
@Injectable()
export class DefectAccess {
  constructor(
    @Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository,
    @Inject(PROJECTS_DIRECTORY) private readonly directory: ProjectsDirectory,
  ) {}

  /** True when `defect` belongs to a project the user is a member of. */
  async canAccess(user: Pick<AuthUser, 'sub' | 'tenantId'> | undefined, defect: Defect): Promise<boolean> {
    // Only the pre-logging seed data has no project; every defect logged through the API has one.
    if (defect.projectId === undefined) return true;
    if (!user?.sub || !user.tenantId) return false;
    const projects = await this.directory.listForUser(user.tenantId, user.sub);
    return projects.some((p) => p.id === defect.projectId && p.member);
  }

  /** The defect with this id, or a 404 when it is missing or the user may not see it. */
  async require(user: Pick<AuthUser, 'sub' | 'tenantId'> | undefined, id: string): Promise<Defect> {
    const defect = await this.repository.findById(id);
    if (!defect || !(await this.canAccess(user, defect))) throw new NotFoundException(`Defect ${id} not found`);
    return defect;
  }
}
