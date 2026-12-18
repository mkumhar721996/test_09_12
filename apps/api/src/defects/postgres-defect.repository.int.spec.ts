import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { PostgresDefectRepository } from './postgres-defect.repository';

const TENANT_A = '00000000-0000-4000-8000-00000000000a';
const TENANT_B = '00000000-0000-4000-8000-00000000000b';

// Runs only against a real database: set DATABASE_URL to a disposable one.
const d = process.env.DATABASE_URL ? describe : describe.skip;

d('PostgresDefectRepository (database)', () => {
  let pool: Pool;

  beforeAll(async () => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    // findById reads defect_attachments (0001) as well as defects (0002).
    for (const file of ['0001_defect_attachments.sql', '0002_defects.sql']) {
      const sql = readFileSync(join(__dirname, '../../migrations', file), 'utf8');
      await pool.query(sql.split('-- Down')[0].replace('-- Up', ''));
    }
  });

  afterAll(async () => {
    await pool.query('DROP TABLE IF EXISTS defects, defect_attachments');
    await pool.end();
  });

  it('stores a defect for its tenant only (AC5, AC6, AC9)', async () => {
    const repo = new PostgresDefectRepository(pool);
    const created = await repo.create(TENANT_A, 'user-1', {
      title: 't',
      description: 'd',
      project: 'P',
      component: 'C',
      severity: 'Major',
      priority: 'High',
    });
    const found = await repo.findById(TENANT_A, created.id);
    expect(found).toMatchObject({ severity: 'Major', priority: 'High', title: 't' });
    await expect(repo.findById(TENANT_B, created.id)).resolves.toBeNull();
  });
});
