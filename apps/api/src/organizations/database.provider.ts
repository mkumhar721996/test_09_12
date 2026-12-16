import { Pool } from 'pg';

export const PG_POOL = Symbol('PG_POOL');

export type PoolGetter = () => Pool;

/**
 * Hands out the pool on first use, so building the module needs no database;
 * a missing DATABASE_URL fails at the first query with a clear error.
 */
export const databaseProvider = {
  provide: PG_POOL,
  useFactory: (): PoolGetter => {
    let pool: Pool | undefined;
    return () => {
      if (!pool) {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error('DATABASE_URL is not set');
        }
        pool = new Pool({ connectionString });
      }
      return pool;
    };
  },
};
