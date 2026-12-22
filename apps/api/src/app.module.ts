import { Module } from '@nestjs/common';
import { AttachmentsModule } from './attachments/attachments.module';
import { DefectsModule } from './defects/defects.module';
import { HealthController } from './health/health.controller';
import { TripsModule } from './trips/trips.module';

@Module({
  imports: [AttachmentsModule, DefectsModule, TripsModule],
  controllers: [HealthController],
})
export class AppModule {}
