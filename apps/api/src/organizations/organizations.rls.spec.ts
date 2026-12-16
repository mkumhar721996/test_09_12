import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { OrganizationsRepository } from './organizations.repository';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

describe('organizations row-level security (real PostgreSQL)', () => {
  let pool: Pool;
  let repo: OrganizationsRepository;

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is required: this spec proves the RLS policy');
    pool = new Pool({ connectionString: url });
    const migration = readFileSync(join(__dirname, '../../migrations/001_organizations.sql'), 'utf8');
    await pool.query('drop table if exists organizations');
    await pool.query(migration);
    // Seed as the connecting role with an admin context so the insert passes the policy.
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("select set_config('app.role', 'wfc_admin', true)");
      await c.query(
        `insert into organizations (id, name, address, admin_name, created_by, fundraising_consultant_id)
         values ($1, 'Org A', '1 A St', 'Ann', 'seed', null), ($2, 'Org B', '2 B St', 'Bob', 'seed', 'fc1')`,
        [A, B],
      );
      await c.query('COMMIT');
    } finally {
      c.release();
    }
    repo = new OrganizationsRepository(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it.each(['org_admin', 'org_staff'] as const)('%s of A lists only A', async (role) => {
    const rows = await repo.listFor({ userId: 'u', role, organizationId: A });
    expect(rows.map((r) => r.id)).toEqual([A]);
  });

  it('wfc_admin lists A and B', async () => {
    const rows = await repo.listFor({ userId: 'u', role: 'wfc_admin', organizationId: null });
    expect(rows.map((r) => r.id).sort()).toEqual([A, B].sort());
  });

  it('fundraising_consultant lists only assigned B', async () => {
    const rows = await repo.listFor({ userId: 'fc1', role: 'fundraising_consultant', organizationId: null });
    expect(rows.map((r) => r.id)).toEqual([B]);
  });

  it('no context set returns no rows (fail closed)', async () => {
    expect((await pool.query('select * from organizations')).rows).toEqual([]);
  });
});
