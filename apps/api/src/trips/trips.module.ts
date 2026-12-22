import { Module } from '@nestjs/common';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TRIP_REPOSITORY } from './trip.repository';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

// TEMPORARY: the repository is an empty in-memory stub (trip creation and persistence land in sibling
// stories), so every trip answers 404 until then.
@Module({
  controllers: [TripsController],
  providers: [TripsService, { provide: TRIP_REPOSITORY, useFactory: () => new InMemoryTripRepository() }],
})
export class TripsModule {}
