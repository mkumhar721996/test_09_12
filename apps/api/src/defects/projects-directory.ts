export const PROJECTS_DIRECTORY = Symbol('PROJECTS_DIRECTORY');

export interface ProjectView {
  id: string;
  name: string;
  components: string[];
}

export interface ProjectsDirectory {
  /** Every project the tenant has, each with whether `userSub` is a member. */
  listForUser(tenantId: string, userSub: string): Promise<(ProjectView & { member: boolean })[]>;
}
