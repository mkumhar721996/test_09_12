import { Pool } from 'pg';
import { EmployeeDirectory, TeamMember } from './employee-directory';

/** Only the direct manager_id link is joined, so reports of reports and other managers' staff never match. */
const DIRECT_REPORTS_SQL = `
  select e.id, e.full_name as name, e.job_title as "jobTitle", e.employment_type as "employmentType"
  from employees e
  join employees m on m.id = e.manager_id
  where m.okta_subject = $1 and e.left_at is null
  order by e.full_name`;

export class PgEmployeeDirectory extends EmployeeDirectory {
  constructor(private readonly pool: Pool) {
    super();
  }

  async findDirectReports(tenantId: string, managerOktaSubject: string): Promise<TeamMember[]> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
      const result = await client.query<TeamMember>(DIRECT_REPORTS_SQL, [managerOktaSubject]);
      await client.query('commit');
      return result.rows;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }
}
