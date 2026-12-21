export const PROJECTS_DIRECTORY = Symbol('PROJECTS_DIRECTORY');

export interface ProjectView {
  id: string;
  name: string;
  components: string[];
}

/** The source of projects, components and membership (Access, Roles and Projects). */
export interface ProjectsDirectory {
  /** Every project the tenant has, each with whether `userSub` is a member. */
  listForUser(tenantId: string, userSub: string): Promise<(ProjectView & { member: boolean })[]>;
}
