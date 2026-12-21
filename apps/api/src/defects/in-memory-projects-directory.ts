import { ProjectsDirectory, ProjectView } from './projects-directory';

export interface SeedProject extends ProjectView {
  members: string[];
}

/** Placeholder until Access, Roles and Projects provides the real source; not tenant scoped. */
export class InMemoryProjectsDirectory implements ProjectsDirectory {
  constructor(private readonly projects: SeedProject[] = []) {}

  async listForUser(_tenantId: string, userSub: string): Promise<(ProjectView & { member: boolean })[]> {
    return this.projects.map(({ id, name, components, members }) => ({
      id,
      name,
      components: [...components],
      member: members.includes(userSub),
    }));
  }
}
