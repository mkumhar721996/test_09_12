import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { seedTrips } from './trips.seed';
import { ACTIVITY_KINDS, Activity, AddActivityInput, Trip } from './trips.types';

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
    if (!Number.isInteger(input.dayIndex) || !trip.days[input.dayIndex]) {
      throw new BadRequestException('dayIndex is outside the trip days');
    }
    if (!ACTIVITY_KINDS.includes(input.kind)) {
      throw new BadRequestException(`kind must be one of ${ACTIVITY_KINDS.join(', ')}`);
    }
    const activity: Activity = {
      id: `TRIP-${this.nextActivityNumber++}`,
      name,
      time: typeof input.time === 'string' ? input.time : '',
      kind: input.kind,
      cost: 0,
      done: false,
    };
    trip.days[input.dayIndex].activities.push(activity);
    return activity;
  }
}
