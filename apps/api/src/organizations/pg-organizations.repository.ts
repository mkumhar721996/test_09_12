import { Inject, Injectable } from '@nestjs/common';
import { PG_POOL, PoolGetter } from './database.provider';
import { OrganizationScope } from './organization-scope';
import { OrganizationsRepository, OrganizationSummary } from './organizations.repository';

@Injectable()
export class PgOrganizationsRepository extends OrganizationsRepository {
  constructor(@Inject(PG_POOL) private readonly getPool: PoolGetter) {
    super();
  }

  async list(scope: OrganizationScope): Promise<OrganizationSummary[]> {
    const pool = this.getPool();
    switch (scope.kind) {
      case 'all':
        return (await pool.query('select id, name from organizations order by name')).rows;
      case 'organization':
        return (
          await pool.query('select id, name from organizations where id = $1 order by name', [
            scope.organizationId,
          ])
        ).rows;
      case 'assigned':
        return (
          await pool.query(
            'select id, name from organizations where fundraising_consultant_id = $1 order by name',
            [scope.consultantId],
          )
        ).rows;
      default:
        return [];
    }
  }
}
