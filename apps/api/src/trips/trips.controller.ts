import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Activity, AddActivityInput, TripWithActivities } from './trip.types';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get(':tripId')
  findOne(@Param('tripId') tripId: string): Promise<TripWithActivities> {
    return this.trips.getTrip(tripId);
  }

  @Post(':tripId/activities')
  addActivity(@Param('tripId') tripId: string, @Body() body: AddActivityInput): Promise<Activity> {
    return this.trips.addActivity(tripId, body);
  }
}
