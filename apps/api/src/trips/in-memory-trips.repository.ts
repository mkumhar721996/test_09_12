import { randomUUID } from 'node:crypto';
import { Activity, NewActivity, Trip } from './trip.types';
import { TripsRepository } from './trips.repository';

interface StoredTrip {
  tenantId: string;
  trip: Trip;
}

const byTime = (a: Activity, b: Activity) => a.time.localeCompare(b.time);

export class InMemoryTripsRepository implements TripsRepository {
  private trips: StoredTrip[] = [];

  /** Stores a trip for a tenant (used by tests). */
  seed(tenantId: string, trip: Trip): void {
    this.trips.push({ tenantId, trip: structuredClone(trip) });
  }

  private find(tenantId: string, id: string): Trip | undefined {
    return this.trips.find((t) => t.tenantId === tenantId && t.trip.id === id)?.trip;
  }

  async findTrip(tenantId: string, id: string): Promise<Trip | null> {
    const trip = this.find(tenantId, id);
    if (!trip) return null;
    const copy = structuredClone(trip);
    copy.days.forEach((day) => day.activities.sort(byTime));
    return copy;
  }

  async addActivity(tenantId: string, tripId: string, input: NewActivity): Promise<Activity | null> {
    const day = this.find(tenantId, tripId)?.days.find((d) => d.index === input.dayIndex);
    if (!day) return null;
    const activity: Activity = { id: randomUUID(), ...input, costEur: 0, done: false };
    day.activities.push(activity);
    return { ...activity };
  }

  async setDone(tenantId: string, tripId: string, activityId: string, done: boolean): Promise<Activity | null> {
    const days = this.find(tenantId, tripId)?.days ?? [];
    const activity = days.flatMap((d) => d.activities).find((a) => a.id === activityId);
    if (!activity) return null;
    activity.done = done;
    return { ...activity };
  }
}
