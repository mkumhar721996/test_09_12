import { Module } from '@nestjs/common';
import { AttachmentsModule } from './attachments/attachments.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [AttachmentsModule],
  controllers: [HealthController],
})
export class AppModule {}
