import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { RolesGuard } from '../auth/roles.guard';
import { DefectAccessModule } from './defect-access.module';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';

@Module({
  imports: [AttachmentsModule, DefectAccessModule],
  controllers: [DefectsController],
  providers: [DefectsService, RolesGuard],
})
export class DefectsModule {}
