import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { Principal } from '../auth/principal';

export const ORGANIZATIONS_REPOSITORY = 'ORGANIZATIONS_REPOSITORY';

export interface OrganizationRow {
  id: string;
  name: string;
  address: string;
  admin: string;
}

@Injectable()
export class OrganizationsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /**
   * Deliberately no `where` on organization: the row-level security policy alone restricts
   * the rows, from the context set on this transaction (ADR-0015).
   */
  async listFor(p: Principal): Promise<OrganizationRow[]> {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(
        "select set_config('app.role', $1, true), set_config('app.org_id', $2, true), set_config('app.user_id', $3, true)",
        [p.role, p.organizationId ?? '', p.userId],
      );
      const { rows } = await c.query<OrganizationRow>(
        'select id, name, address, admin_name as admin from organizations order by name',
      );
      await c.query('COMMIT');
      return rows;
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
  }
}
