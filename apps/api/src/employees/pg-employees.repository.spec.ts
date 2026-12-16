import { readFileSync } from 'fs';
import { join } from 'path';
import { PgEmployeesRepository } from './pg-employees.repository';

function fakePool(rows: unknown[] = [{ id: 'emp-1' }]) {
  const calls: string[] = [];
  const client = {
    query: jest.fn(async (sql: string) => {
      calls.push(sql);
      return { rows };
    }),
    release: jest.fn(),
  };
  return { calls, client, pool: { connect: async () => client } };
}

describe('PgEmployeesRepository', () => {
  it('sets the tenant before any query, inside a transaction', async () => {
    const { calls, pool } = fakePool();
    await new PgEmployeesRepository(pool as never).findByOkta('t1', 'okta|amara');
    expect(calls[0]).toBe('BEGIN');
    expect(calls[1]).toContain("set_config('app.tenant_id'");
    expect(calls[2]).toMatch(/^SELECT/);
    expect(calls[3]).toBe('COMMIT');
  });

  it('names columns explicitly and never touches pay, bank or tax columns', async () => {
    const { calls, pool } = fakePool();
    const repo = new PgEmployeesRepository(pool as never);
    await repo.findByOkta('t1', 'okta|amara');
    await repo.updateContact('t1', 'okta|amara', { phone: '1', personalEmail: 'a@b.co', address: 'x' });
    const issued = calls.filter((sql) => /SELECT employee|SELECT id|UPDATE/.test(sql)).join('\n');
    expect(issued).not.toMatch(/\*|salary|bank_id|tax_id/);
  });

  it('returns null when no row matches and rolls back on error', async () => {
    const { pool } = fakePool([]);
    expect(await new PgEmployeesRepository(pool as never).findByOkta('t1', 'x')).toBeNull();
    const failing = fakePool();
    failing.client.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT id')) throw new Error('boom');
      return { rows: [] };
    });
    await expect(
      new PgEmployeesRepository(failing.pool as never).findByOkta('t1', 'x'),
    ).rejects.toThrow('boom');
    expect(failing.client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(failing.client.release).toHaveBeenCalled();
  });
});

describe('PgEmployeesRepository defence in depth', () => {
  it('filters by tenant_id as well as okta_subject', async () => {
    const queries: { sql: string; params?: unknown[] }[] = [];
    const client = {
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        return { rows: [] };
      }),
      release: jest.fn(),
    };
    const repo = new PgEmployeesRepository({ connect: async () => client } as never);
    await repo.findByOkta('t1', 'okta|amara');
    await repo.updateContact('t1', 'okta|amara', { phone: '1', personalEmail: 'a@b.co', address: 'x' });
    const data = queries.filter((q) => /^\s*(SELECT id|UPDATE)/.test(q.sql));
    expect(data).toHaveLength(2);
    for (const q of data) {
      expect(q.sql).toMatch(/tenant_id = \$/);
      expect(q.params).toContain('t1');
    }
  });

  it('surfaces the original error when ROLLBACK itself fails', async () => {
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith('SELECT id')) throw new Error('original');
        if (sql === 'ROLLBACK') throw new Error('rollback failed');
        return { rows: [] };
      }),
      release: jest.fn(),
    };
    const repo = new PgEmployeesRepository({ connect: async () => client } as never);
    await expect(repo.findByOkta('t1', 'x')).rejects.toThrow('original');
    expect(client.release).toHaveBeenCalled();
  });
});

describe('001_employees.sql', () => {
  const sql = readFileSync(join(__dirname, '../../migrations/001_employees.sql'), 'utf8');
  it('enables row-level security with a tenant_id policy', () => {
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toMatch(/CREATE POLICY[\s\S]*tenant_id/);
  });
  it('forces row-level security so the table owner cannot bypass it', () => {
    expect(sql).toContain('FORCE ROW LEVEL SECURITY');
  });
});
