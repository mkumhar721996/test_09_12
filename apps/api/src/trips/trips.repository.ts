import { Activity, NewActivity, Trip } from './trip.types';

export const TRIPS_REPOSITORY = Symbol('TRIPS_REPOSITORY');

/** Every method is scoped to one tenant (ADR-0015). */
export interface TripsRepository {
  /** Days in order, each with its activities sorted by time ascending. */
  findTrip(tenantId: string, id: string): Promise<Trip | null>;
  /** Resolves null when the trip, or the day on it, does not exist. */
  addActivity(tenantId: string, tripId: string, input: NewActivity): Promise<Activity | null>;
  /** Resolves null when no such activity exists on the trip. */
  setDone(tenantId: string, tripId: string, activityId: string, done: boolean): Promise<Activity | null>;
}
