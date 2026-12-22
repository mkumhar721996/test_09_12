import { Controller, Get, Param } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { TripUser } from './trip-user';
import { TripDetail, TripSummary } from './trip.types';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get()
  list(@TripUser() user: AuthUser): Promise<TripSummary[]> {
    return this.trips.list(user);
  }

  @Get(':id')
  findOne(@TripUser() user: AuthUser, @Param('id') id: string): Promise<TripDetail> {
    return this.trips.get(user, id);
  }
}
