import { Injectable } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { ContactDetails, EmployeeRow, EmployeesRepository } from './employees.repository';

// Explicit column list: salary, bank_id and tax_id are never selected here.
const COLUMNS = `id, name, employee_number, job_title, employment_type, department, manager,
  to_char(start_date, 'FMDD Mon YYYY') AS start_date, location, work_email, phone, personal_email, address`;

interface Queryable {
  connect(): Promise<Pick<PoolClient, 'query' | 'release'>>;
}

@Injectable()
export class PgEmployeesRepository implements EmployeesRepository {
  private readonly pool: Queryable;

  constructor(pool?: Queryable) {
    this.pool = pool ?? new Pool({ connectionString: process.env.DATABASE_URL });
  }

  findByOkta(tenantId: string, subject: string): Promise<EmployeeRow | null> {
    return this.inTenant(tenantId, async (client) => {
      const res = await client.query(
        `SELECT ${COLUMNS} FROM employees WHERE okta_subject = $1 AND tenant_id = $2`,
        [subject, tenantId],
      );
      return (res.rows[0] as EmployeeRow | undefined) ?? null;
    });
  }

  updateContact(
    tenantId: string,
    subject: string,
    contact: ContactDetails,
  ): Promise<EmployeeRow | null> {
    return this.inTenant(tenantId, async (client) => {
      const res = await client.query(
        `UPDATE employees SET phone = $2, personal_email = $3, address = $4
         WHERE okta_subject = $1 AND tenant_id = $5 RETURNING ${COLUMNS}`,
        [subject, contact.phone, contact.personalEmail, contact.address, tenantId],
      );
      return (res.rows[0] as EmployeeRow | undefined) ?? null;
    });
  }

  private async inTenant<T>(
    tenantId: string,
    work: (client: Pick<PoolClient, 'query'>) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      // A failed ROLLBACK must not mask the original error.
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }
}
