import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { TeamModule } from './team/team.module';

@Module({
  imports: [TeamModule],
  controllers: [HealthController],
})
export class AppModule {}
