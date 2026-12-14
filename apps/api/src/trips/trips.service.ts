import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { seedTrips } from './trips.seed';
import { ACTIVITY_KINDS, Activity, AddActivityInput, Trip } from './trips.types';

export const MAX_NAME_LENGTH = 100;
export const MAX_ACTIVITIES_PER_TRIP = 200;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// In-memory store: no database layer exists in this API yet. Swap behind this service.
@Injectable()
export class TripsService {
  private readonly trips = new Map<string, Trip>(seedTrips().map((t) => [t.id, t]));
  private nextActivityNumber = 110;

  getTrip(id: string): Trip {
    const trip = this.trips.get(id);
    if (!trip) throw new NotFoundException(`Trip ${id} not found`);
    return trip;
  }

  addActivity(tripId: string, input: AddActivityInput): Activity {
    const trip = this.getTrip(tripId);
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    if (!name) throw new BadRequestException('name must not be empty');
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(`name must be at most ${MAX_NAME_LENGTH} characters`);
    }
    const time = input.time ?? '';
    if (typeof time !== 'string' || (time !== '' && !TIME_PATTERN.test(time))) {
      throw new BadRequestException('time must be HH:MM');
    }
    const count = trip.days.reduce((n, d) => n + d.activities.length, 0);
    if (count >= MAX_ACTIVITIES_PER_TRIP) {
      throw new BadRequestException(`a trip holds at most ${MAX_ACTIVITIES_PER_TRIP} activities`);
    }
    if (!Number.isInteger(input.dayIndex) || !trip.days[input.dayIndex]) {
      throw new BadRequestException('dayIndex is outside the trip days');
    }
    if (!ACTIVITY_KINDS.includes(input.kind)) {
      throw new BadRequestException(`kind must be one of ${ACTIVITY_KINDS.join(', ')}`);
    }
    const activity: Activity = {
      id: `TRIP-${this.nextActivityNumber++}`,
      name,
      time,
      kind: input.kind,
      cost: 0,
      done: false,
    };
    trip.days[input.dayIndex].activities.push(activity);
    return activity;
  }
}
