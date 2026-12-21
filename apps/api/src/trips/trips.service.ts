import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ACTIVITY_KINDS, Activity, ActivityKind, NewActivity, Trip } from './trip.types';
import { TRIPS_REPOSITORY, TripsRepository } from './trips.repository';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

interface ActivityBody {
  dayIndex?: unknown;
  title?: unknown;
  time?: unknown;
  kind?: unknown;
}

function parseNewActivity(body: ActivityBody): NewActivity {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) throw new BadRequestException('Enter a name for this activity.');
  if (typeof body.time !== 'string' || !TIME.test(body.time)) throw new BadRequestException('Time must be HH:MM.');
  if (!ACTIVITY_KINDS.includes(body.kind as ActivityKind)) throw new BadRequestException('Unknown activity type.');
  if (!Number.isInteger(body.dayIndex)) throw new BadRequestException('Day must be a whole number.');
  return { title, time: body.time, kind: body.kind as ActivityKind, dayIndex: body.dayIndex as number };
}

@Injectable()
export class TripsService {
  constructor(@Inject(TRIPS_REPOSITORY) private readonly repo: TripsRepository) {}

  async getTrip(tenantId: string, id: string): Promise<Trip> {
    const trip = await this.repo.findTrip(tenantId, id);
    if (!trip) throw new NotFoundException('Trip not found.');
    return trip;
  }

  async addActivity(tenantId: string, tripId: string, body: ActivityBody): Promise<Activity> {
    const trip = await this.getTrip(tenantId, tripId);
    const input = parseNewActivity(body);
    if (!trip.days.some((d) => d.index === input.dayIndex)) throw new BadRequestException('Unknown day.');
    const activity = await this.repo.addActivity(tenantId, tripId, input);
    if (!activity) throw new NotFoundException('Trip not found.');
    return activity;
  }

  async setDone(tenantId: string, tripId: string, activityId: string, done: unknown): Promise<Activity> {
    if (typeof done !== 'boolean') throw new BadRequestException('done must be true or false.');
    const activity = await this.repo.setDone(tenantId, tripId, activityId, done);
    if (!activity) throw new NotFoundException('Activity not found.');
    return activity;
  }
}
