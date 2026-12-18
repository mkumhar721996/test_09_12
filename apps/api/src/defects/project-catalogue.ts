import { Pool } from 'pg';
import { inTenant } from './in-tenant';

export const PROJECT_CATALOGUE = Symbol('PROJECT_CATALOGUE');

export interface ProjectComponent {
  project: string;
  component: string;
}

/** The projects and components a defect can be filed against; story 036 maintains the rows. */
export interface ProjectCatalogue {
  list(tenantId: string): Promise<ProjectComponent[]>;
}

export class InMemoryProjectCatalogue implements ProjectCatalogue {
  constructor(private readonly rows: Record<string, ProjectComponent[]> = {}) {}

  async list(tenantId: string): Promise<ProjectComponent[]> {
    return this.rows[tenantId] ?? [];
  }
}

export class PostgresProjectCatalogue implements ProjectCatalogue {
  constructor(private readonly pool: Pool) {}

  list(tenantId: string): Promise<ProjectComponent[]> {
    return inTenant(this.pool, tenantId, async (client) => {
      const { rows } = await client.query<ProjectComponent>(
        'SELECT project, component FROM project_components ORDER BY project, component',
      );
      return rows;
    });
  }
}
