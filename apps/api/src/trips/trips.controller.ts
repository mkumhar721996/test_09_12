import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { TripsService } from './trips.service';
import { Activity, AddActivityInput, Trip } from './trips.types';

@Controller('trips')
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get(':id')
  getTrip(@Param('id') id: string): Trip {
    return this.trips.getTrip(id);
  }

  @Post(':id/activities')
  addActivity(@Param('id') id: string, @Body() body: AddActivityInput): Activity {
    return this.trips.addActivity(id, body);
  }
}
