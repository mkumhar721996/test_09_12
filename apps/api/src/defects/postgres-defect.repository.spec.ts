import { Pool } from 'pg';
import { Defect } from './defect.types';
import { PostgresDefectRepository } from './postgres-defect.repository';

type Call = { text: string; values?: unknown[] };

function fakePool(results: Array<{ rows?: unknown[]; rowCount?: number }>) {
  const calls: Call[] = [];
  const queue = [...results];
  const client = {
    query: jest.fn(async (text: string, values?: unknown[]) => {
      calls.push({ text, values });
      const isControl = /^(BEGIN|COMMIT|ROLLBACK)$/.test(text) || text.includes('set_config');
      return isControl ? { rows: [], rowCount: 0 } : (queue.shift() ?? { rows: [], rowCount: 0 });
    }),
    release: jest.fn(),
  };
  const pool = { connect: jest.fn(async () => client) } as unknown as Pool;
  return { pool, calls, client };
}

const defectRow = {
  id: 'DEF-1042',
  title: 'Checkout total ignores discount code',
  description: 'Body',
  component: 'Checkout',
  severity: 'Major',
  priority: 'High',
  project: 'Storefront',
  reporter: 'Priya Kowalski',
  reported_at: new Date('2026-12-01T10:00:00Z'),
  version: 7,
};

describe('PostgresDefectRepository', () => {
  it('AC1: maps a row and its attachment metadata to a Defect', async () => {
    const { pool } = fakePool([
      { rows: [defectRow] },
      { rows: [{ id: 'a1', file_name: 'checkout-total-bug.png', content_type: 'image/png', size_bytes: '2048' }] },
    ]);
    const defect = await new PostgresDefectRepository(pool).findById('tenant-a', 'DEF-1042');
    expect(defect).toEqual({
      id: 'DEF-1042',
      title: 'Checkout total ignores discount code',
      description: 'Body',
      component: 'Checkout',
      severity: 'Major',
      priority: 'High',
      project: 'Storefront',
      reporter: 'Priya Kowalski',
      reportedAt: '2026-12-01T10:00:00.000Z',
      version: 7,
      attachments: [{ id: 'a1', fileName: 'checkout-total-bug.png', contentType: 'image/png', sizeBytes: 2048 }],
    });
  });

  it('never selects the attachment content and sets the tenant first', async () => {
    const { pool, calls } = fakePool([{ rows: [defectRow] }, { rows: [] }]);
    await new PostgresDefectRepository(pool).findById('other-tenant', 'DEF-1042');
    expect(calls.map((c) => c.text).join(' ')).not.toMatch(/\bcontent\b(?!_type)/);
    const tenantCall = calls.find((c) => c.text.includes('set_config'));
    expect(tenantCall?.values).toEqual(['other-tenant']);
    expect(calls.indexOf(tenantCall as Call)).toBeLessThan(calls.findIndex((c) => c.text.includes('FROM defects')));
  });

  it('returns null when the defect does not exist', async () => {
    const { pool } = fakePool([{ rows: [] }]);
    expect(await new PostgresDefectRepository(pool).findById('tenant-a', 'DEF-0')).toBeNull();
  });

  const next = { id: 'DEF-1042', title: 'New', description: 'D', component: 'Payments', severity: 'Minor', priority: null, version: 8 } as Defect;

  it('AC6: saves with a compare-and-set on version and returns true when one row changed', async () => {
    const { pool, calls } = fakePool([{ rowCount: 1 }]);
    expect(await new PostgresDefectRepository(pool).save('tenant-a', next, 7)).toBe(true);
    const update = calls.find((c) => c.text.includes('UPDATE defects'));
    expect(update?.text).toContain('version = version + 1');
    expect(update?.text).toContain('AND version = $');
    expect(update?.values).toEqual(expect.arrayContaining(['tenant-a', 'DEF-1042', 7]));
  });

  it('AC6: save returns false when no row matched the expected version', async () => {
    const { pool } = fakePool([{ rowCount: 0 }]);
    expect(await new PostgresDefectRepository(pool).save('tenant-a', next, 6)).toBe(false);
  });

  it('rolls back and releases the connection when a query fails', async () => {
    const { pool, client } = fakePool([]);
    client.query.mockImplementation(async (text: string) => {
      if (text.includes('FROM defects')) throw new Error('boom');
      return { rows: [], rowCount: 0 };
    });
    await expect(new PostgresDefectRepository(pool).findById('tenant-a', 'x')).rejects.toThrow('boom');
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalled();
  });
});
