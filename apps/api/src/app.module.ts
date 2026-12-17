import { Module } from '@nestjs/common';
import { AttachmentsModule } from './attachments/attachments.module';
import { DefectsModule } from './defects/defects.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [AttachmentsModule, DefectsModule],
  controllers: [HealthController],
})
export class AppModule {}
