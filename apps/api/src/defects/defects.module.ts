import { Module } from '@nestjs/common';
import { DEFECT_REPOSITORY } from './defect.repository';
import { DefectsController } from './defects.controller';
import { InMemoryDefectRepository } from './in-memory-defect.repository';

// TEMPORARY: the repository is an empty in-memory stub (no seed or write path yet), so
// GET /defects/:id returns 404 until defect creation/persistence lands in a sibling story.
@Module({
  controllers: [DefectsController],
  providers: [{ provide: DEFECT_REPOSITORY, useFactory: () => new InMemoryDefectRepository() }],
})
export class DefectsModule {}
