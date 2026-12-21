import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, AuthUser } from '../auth/auth-user';
import { RolesGuard } from '../auth/roles.guard';
import { Activity, Trip } from './trip.types';
import { TripsService } from './trips.service';

// Reaching RolesGuard means the request is authenticated, so `user` is set.
const tenantOf = (req: AuthenticatedRequest): string => (req.user as AuthUser).tenantId;

@Controller('trips/:id')
@UseGuards(RolesGuard)
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get()
  get(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string): Promise<Trip> {
    return this.trips.getTrip(tenantOf(req), id);
  }

  @Post('activities')
  addActivity(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
  ): Promise<Activity> {
    return this.trips.addActivity(tenantOf(req), id, body ?? {});
  }

  @Patch('activities/:activityId')
  setDone(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @Body() body: { done?: unknown },
  ): Promise<Activity> {
    return this.trips.setDone(tenantOf(req), id, activityId, body?.done);
  }
}
