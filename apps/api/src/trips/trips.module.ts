import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { RolesGuard } from '../auth/roles.guard';
import { PostgresTripsRepository } from './postgres-trips.repository';
import { TripsController } from './trips.controller';
import { TRIPS_REPOSITORY } from './trips.repository';
import { TripsService } from './trips.service';

@Module({
  controllers: [TripsController],
  providers: [
    TripsService,
    RolesGuard,
    {
      provide: TRIPS_REPOSITORY,
      // The pool connects lazily, on the first query.
      useFactory: () => new PostgresTripsRepository(new Pool({ connectionString: process.env.DATABASE_URL })),
    },
  ],
})
export class TripsModule {}
