import { Module } from '@nestjs/common';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TRIP_REPOSITORY } from './trip.repository';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

// TEMPORARY: the repository is an empty in-memory stub; the first trip arrives through POST /trips
// and is lost on restart until PostgreSQL persistence lands in a later story.
@Module({
  controllers: [TripsController],
  providers: [TripsService, { provide: TRIP_REPOSITORY, useFactory: () => new InMemoryTripRepository() }],
})
export class TripsModule {}
