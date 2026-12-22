import { Injectable } from '@nestjs/common';
import { TripRepository } from './trip.repository';
import { Activity, Trip } from './trip.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryTripRepository implements TripRepository {
  private readonly trips = new Map<string, Trip>();
  private readonly activities: Activity[] = [];

  constructor(trips: Trip[] = []) {
    for (const trip of trips) this.trips.set(trip.id, trip);
  }

  async findTrip(id: string): Promise<Trip | null> {
    return this.trips.get(id) ?? null;
  }

  async listActivities(tripId: string): Promise<Activity[]> {
    return this.activities.filter((a) => a.tripId === tripId).map((a) => ({ ...a }));
  }

  async addActivity(activity: Omit<Activity, 'id'>): Promise<Activity> {
    const created = { ...activity, id: `ACT-${this.activities.length + 1}` };
    this.activities.push(created);
    return { ...created };
  }
}
