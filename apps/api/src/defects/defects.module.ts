import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { PostgresDefectRepository } from './postgres-defect.repository';
import { PROJECT_CATALOGUE, PostgresProjectCatalogue } from './project-catalogue';

// The pool connects lazily, on the first query. Both providers share it.
const POOL = Symbol('DEFECTS_POOL');

@Module({
  controllers: [DefectsController],
  providers: [
    { provide: POOL, useFactory: () => new Pool({ connectionString: process.env.DATABASE_URL }) },
    { provide: DEFECT_REPOSITORY, inject: [POOL], useFactory: (pool: Pool) => new PostgresDefectRepository(pool) },
    { provide: PROJECT_CATALOGUE, inject: [POOL], useFactory: (pool: Pool) => new PostgresProjectCatalogue(pool) },
  ],
})
export class DefectsModule {}
