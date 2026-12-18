import { Pool } from 'pg';
import { InMemoryProjectCatalogue, PostgresProjectCatalogue } from './project-catalogue';

describe('InMemoryProjectCatalogue', () => {
  it('lists only the tenant rows', async () => {
    const catalogue = new InMemoryProjectCatalogue({ t1: [{ project: 'P', component: 'C' }] });
    await expect(catalogue.list('t1')).resolves.toEqual([{ project: 'P', component: 'C' }]);
    await expect(catalogue.list('t2')).resolves.toEqual([]);
  });
});

describe('PostgresProjectCatalogue', () => {
  it('sets the tenant before reading project_components', async () => {
    const queries: string[] = [];
    const client = {
      query: jest.fn(async (sql: string) => {
        queries.push(sql);
        return { rows: [{ project: 'P', component: 'C' }] };
      }),
      release: jest.fn(),
    };
    const pool = { connect: async () => client } as unknown as Pool;
    await expect(new PostgresProjectCatalogue(pool).list('t1')).resolves.toEqual([{ project: 'P', component: 'C' }]);
    expect(queries[1]).toContain('set_config');
    expect(queries[2]).toContain('FROM project_components');
  });
});
