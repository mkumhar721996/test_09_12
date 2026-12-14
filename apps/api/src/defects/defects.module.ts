import { Module } from '@nestjs/common';
import { DefectsController } from './defects.controller';
import { DefectsRepository } from './defects.repository';
import { DefectsService } from './defects.service';
import { InMemoryDefectsRepository } from './in-memory-defects.repository';

@Module({
  controllers: [DefectsController],
  providers: [DefectsService, { provide: DefectsRepository, useClass: InMemoryDefectsRepository }],
})
export class DefectsModule {}
