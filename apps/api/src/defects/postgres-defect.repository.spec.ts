import { Pool } from 'pg';
import { PostgresDefectRepository } from './postgres-defect.repository';

const ID = '11111111-1111-4111-8111-111111111111';
const row = {
  id: ID,
  title: 't',
  description: 'd',
  project: 'P',
  component: 'C',
  severity: 'Major',
  priority: 'High',
};

function fakePool(respond: (sql: string) => unknown[]) {
  const calls: { sql: string; params?: unknown[] }[] = [];
  const client = {
    query: async (sql: string, params?: unknown[]) => {
      calls.push({ sql, params });
      return { rows: respond(sql) };
    },
    release: () => undefined,
  };
  return { pool: { connect: async () => client } as unknown as Pool, calls };
}

describe('PostgresDefectRepository', () => {
  it('sets the tenant before inserting and returns the new defect (AC5)', async () => {
    const { pool, calls } = fakePool(() => [row]);
    const created = await new PostgresDefectRepository(pool).create('tenant-1', 'user-1', {
      title: 't',
      description: 'd',
      project: 'P',
      component: 'C',
      severity: 'Major',
      priority: 'High',
    });
    const tenantAt = calls.findIndex((c) => c.sql.includes('set_config'));
    const insertAt = calls.findIndex((c) => c.sql.includes('INSERT INTO defects'));
    expect(tenantAt).toBeGreaterThan(-1);
    expect(tenantAt).toBeLessThan(insertAt);
    expect(calls[tenantAt].params).toEqual(['tenant-1']);
    expect(created).toEqual({ ...row, attachments: [] });
  });

  it('finds a defect with its attachments (AC5)', async () => {
    const { pool } = fakePool((sql) =>
      sql.includes('FROM defects')
        ? [row]
        : [{ id: 'a1', file_name: 'x.log', content_type: 'text/plain', size_bytes: '12' }],
    );
    await expect(new PostgresDefectRepository(pool).findById('tenant-1', ID)).resolves.toEqual({
      ...row,
      attachments: [{ id: 'a1', fileName: 'x.log', contentType: 'text/plain', sizeBytes: 12 }],
    });
  });

  it('returns null without querying for an id that is not a uuid', async () => {
    const { pool, calls } = fakePool(() => []);
    await expect(new PostgresDefectRepository(pool).findById('tenant-1', 'DEF-1')).resolves.toBeNull();
    expect(calls).toEqual([]);
  });

  it('returns null when no row is visible', async () => {
    const { pool } = fakePool(() => []);
    await expect(new PostgresDefectRepository(pool).findById('tenant-1', ID)).resolves.toBeNull();
  });
});
