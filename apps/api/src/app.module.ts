import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { TripsModule } from './trips/trips.module';

@Module({
  imports: [TripsModule],
  controllers: [HealthController],
})
export class AppModule {}
