import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { PostgresDefectRepository } from './postgres-defect.repository';

// Defects are read and updated here; rows are created by the create-defect story.
@Module({
  controllers: [DefectsController],
  providers: [
    DefectsService,
    {
      provide: DEFECT_REPOSITORY,
      // The pool connects lazily, on the first query.
      useFactory: () => new PostgresDefectRepository(new Pool({ connectionString: process.env.DATABASE_URL })),
    },
  ],
})
export class DefectsModule {}
