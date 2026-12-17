import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { OrganizationsModule } from './organizations/organizations.module';

@Module({
  imports: [OrganizationsModule],
  controllers: [HealthController],
})
export class AppModule {}
