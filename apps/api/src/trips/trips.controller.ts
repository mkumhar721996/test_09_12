import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Activity, NewActivityInput, NewTripInput, Trip } from './trip.types';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Post()
  create(@Body() body: NewTripInput): Promise<Trip> {
    return this.trips.create(body);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Trip> {
    return this.trips.get(id);
  }

  @Post(':id/activities')
  addActivity(@Param('id') id: string, @Body() body: NewActivityInput): Promise<Activity> {
    return this.trips.addActivity(id, body);
  }
}
