import { Module } from '@nestjs/common';
import { EmployeesModule } from './employees/employees.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [EmployeesModule],
  controllers: [HealthController],
})
export class AppModule {}
