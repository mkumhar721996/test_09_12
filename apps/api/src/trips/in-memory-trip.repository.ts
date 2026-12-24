import { Injectable } from '@nestjs/common';
import { Activity, Trip, TripRepository } from './trip.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryTripRepository implements TripRepository {
  private readonly trips = new Map<string, Trip>();

  constructor(trips: Trip[] = []) {
    for (const trip of trips) this.trips.set(trip.id, structuredClone(trip));
  }

  async create(trip: Trip): Promise<Trip> {
    this.trips.set(trip.id, structuredClone(trip));
    return structuredClone(trip);
  }

  async findById(id: string): Promise<Trip | null> {
    const trip = this.trips.get(id);
    return trip ? structuredClone(trip) : null;
  }

  async addActivity(tripId: string, dayIndex: number, activity: Activity): Promise<Activity | null> {
    const day = this.trips.get(tripId)?.days[dayIndex];
    if (!day) return null;
    day.activities.push({ ...activity });
    return { ...activity };
  }
}
