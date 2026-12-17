import { PgOrganizationsRepository } from './pg-organizations.repository';

function fakePool() {
  const calls: Array<[string, unknown[] | undefined]> = [];
  const client = {
    query: jest.fn(async (sql: string, params?: unknown[]) => {
      calls.push([sql, params]);
      return { rows: [{ id: 'a', name: 'A' }] };
    }),
    release: jest.fn(),
  };
  const repo = new PgOrganizationsRepository((() => ({ connect: async () => client })) as never);
  return { repo, calls, client };
}

describe('PgOrganizationsRepository', () => {
  it('sets the tenant setting, then filters by organization id', async () => {
    const { repo, calls, client } = fakePool();
    await repo.list({ kind: 'organization', organizationId: 'org-1' });
    expect(calls[1][1]).toEqual(['organization', 'org-1', '']);
    expect(calls[2]).toEqual([expect.stringContaining('where id = $1'), ['org-1']]);
    expect(calls[3][0]).toBe('commit');
    expect(client.release).toHaveBeenCalled();
  });

  it('filters assigned organizations by consultant', async () => {
    const { repo, calls } = fakePool();
    await repo.list({ kind: 'assigned', consultantId: 'fc-1' });
    expect(calls[1][1]).toEqual(['assigned', '', 'fc-1']);
    expect(calls[2]).toEqual([expect.stringContaining('fundraising_consultant_id = $1'), ['fc-1']]);
  });

  it('lists everything for all scope without a filter', async () => {
    const { repo, calls } = fakePool();
    await repo.list({ kind: 'all' });
    expect(calls[2][0]).not.toContain('where');
  });

  it('rolls back and releases on failure', async () => {
    const { repo, client } = fakePool();
    client.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('select id')) throw new Error('boom');
      return { rows: [] };
    });
    await expect(repo.list({ kind: 'all' })).rejects.toThrow('boom');
    expect(client.query).toHaveBeenCalledWith('rollback');
    expect(client.release).toHaveBeenCalled();
  });

  it('returns nothing for none scope without touching the database', async () => {
    const { repo, client } = fakePool();
    expect(await repo.list({ kind: 'none' })).toEqual([]);
    expect(client.query).not.toHaveBeenCalled();
  });
});
