import { Module } from '@nestjs/common';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';

// TEMPORARY: the repository is an empty in-memory stub (no seed or creation path yet), so
// GET/PATCH /defects/:id return 404 until defect creation/persistence lands in a sibling story.
@Module({
  controllers: [DefectsController],
  providers: [DefectsService, { provide: DEFECT_REPOSITORY, useFactory: () => new InMemoryDefectRepository() }],
})
export class DefectsModule {}
