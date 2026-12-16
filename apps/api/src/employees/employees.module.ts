import { Module } from '@nestjs/common';
import { JWKS_RESOLVER, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EmployeesController } from './employees.controller';
import { EMPLOYEES_REPOSITORY } from './employees.repository';
import { PgEmployeesRepository } from './pg-employees.repository';

@Module({
  controllers: [EmployeesController],
  providers: [
    JwtAuthGuard,
    // Undefined in production (remote Okta JWKS); tests override it with a local key.
    { provide: JWKS_RESOLVER, useFactory: () => undefined },
    { provide: EMPLOYEES_REPOSITORY, useFactory: () => new PgEmployeesRepository() }],
})
export class EmployeesModule {}
