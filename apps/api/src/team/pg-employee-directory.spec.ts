import { Pool } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PgEmployeeDirectory } from './pg-employee-directory';

const url = process.env.TEST_DATABASE_URL;
if (!url) console.warn('pg-employee-directory.spec skipped: TEST_DATABASE_URL is not set');
const maybe = url ? describe : describe.skip;

maybe('PgEmployeeDirectory', () => {
  const t1 = '00000000-0000-0000-0000-000000000001';
  const t2 = '00000000-0000-0000-0000-000000000002';
  const id = (n: number) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
  let pool: Pool;

  beforeAll(async () => {
    pool = new Pool({ connectionString: url });
    const migrations = join(__dirname, '../../migrations');
    await pool.query(readFileSync(join(migrations, '0001_employees.down.sql'), 'utf8'));
    await pool.query(readFileSync(join(migrations, '0001_employees.sql'), 'utf8'));
    const insert = (n: number, tenant: string, name: string, manager: number | null, left = false, sub: string | null = null) =>
      pool.query(
        `insert into employees (id, tenant_id, full_name, job_title, employment_type, manager_id, left_at, okta_subject)
         values ($1,$2,$3,'Title','Full-time, permanent',$4,$5,$6)`,
        [id(n), tenant, name, manager ? id(manager) : null, left ? new Date() : null, sub],
      );
    await insert(1, t1, 'M', null, false, 'okta-m');
    await insert(2, t1, 'B', 1);
    await insert(3, t1, 'A', 1);
    await insert(4, t1, 'C', 3);
    await insert(5, t1, 'D', 6);
    await insert(6, t1, 'Other manager', null);
    await insert(7, t1, 'E', 1, true);
    await insert(11, t2, 'M', null, false, 'okta-m2');
    await insert(12, t2, 'Leak', 11);
  });
  afterAll(async () => {
    await pool.query(readFileSync(join(__dirname, '../../migrations/0001_employees.down.sql'), 'utf8'));
    await pool.end();
  });

  it('lists only direct reports who have not left', async () => {
    const names = (await new PgEmployeeDirectory(pool).findDirectReports(t1, 'okta-m')).map((m) => m.name);
    expect(names).toEqual(['A', 'B']);
    expect(names).not.toContain('C');
    expect(names).not.toContain('D');
    expect(names).not.toContain('E');
  });

  it('never leaks another tenant', async () => {
    const names = (await new PgEmployeeDirectory(pool).findDirectReports(t1, 'okta-m2')).map((m) => m.name);
    expect(names).toEqual([]);
  });
});
