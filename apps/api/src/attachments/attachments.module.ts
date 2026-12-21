import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { RolesGuard } from '../auth/roles.guard';
import { DefectAccessModule } from '../defects/defect-access.module';
import { AttachmentsController } from './attachments.controller';
import { ATTACHMENTS_REPOSITORY } from './attachments.repository';
import { AttachmentsService } from './attachments.service';
import { PostgresAttachmentsRepository } from './postgres-attachments.repository';

@Module({
  imports: [DefectAccessModule],
  controllers: [AttachmentsController],
  exports: [AttachmentsService],
  providers: [
    AttachmentsService,
    RolesGuard,
    {
      provide: ATTACHMENTS_REPOSITORY,
      // The pool connects lazily, on the first query.
      useFactory: () => new PostgresAttachmentsRepository(new Pool({ connectionString: process.env.DATABASE_URL })),
    },
  ],
})
export class AttachmentsModule {}
