import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard, TOKEN_VERIFIER, oktaTokenVerifierFromEnv } from './auth/auth.guard';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { OrganizationsModule } from './organizations/organizations.module';

@Module({
  imports: [DatabaseModule, OrganizationsModule],
  controllers: [HealthController],
  providers: [
    { provide: TOKEN_VERIFIER, useFactory: oktaTokenVerifierFromEnv },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
