import { Inject, Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { PG_POOL, PoolGetter } from './database.provider';
import { OrganizationScope } from './organization-scope';
import { OrganizationsRepository, OrganizationSummary } from './organizations.repository';

@Injectable()
export class PgOrganizationsRepository extends OrganizationsRepository {
  constructor(@Inject(PG_POOL) private readonly getPool: PoolGetter) {
    super();
  }

  async list(scope: OrganizationScope): Promise<OrganizationSummary[]> {
    if (scope.kind === 'none') {
      return [];
    }
    const client = await this.getPool().connect();
    try {
      await client.query('begin');
      // ADR-0015: set the tenant for this transaction before any query; row-level security enforces it.
      await client.query(
        "select set_config('app.scope', $1, true), set_config('app.tenant_id', $2, true), set_config('app.consultant_id', $3, true)",
        [
          scope.kind,
          scope.kind === 'organization' ? scope.organizationId : '',
          scope.kind === 'assigned' ? scope.consultantId : '',
        ],
      );
      const rows = (await this.query(client, scope)).rows;
      await client.query('commit');
      return rows;
    } catch (err) {
      await client.query('rollback');
      throw err;
    } finally {
      client.release();
    }
  }

  private query(client: PoolClient, scope: Exclude<OrganizationScope, { kind: 'none' }>) {
    switch (scope.kind) {
      case 'all':
        return client.query('select id, name from organizations order by name');
      case 'organization':
        return client.query('select id, name from organizations where id = $1 order by name', [
          scope.organizationId,
        ]);
      case 'assigned':
        return client.query(
          'select id, name from organizations where fundraising_consultant_id = $1 order by name',
          [scope.consultantId],
        );
    }
  }
}
