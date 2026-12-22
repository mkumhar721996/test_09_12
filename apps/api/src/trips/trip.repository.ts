import { Activity, Trip } from './trip.types';

export const TRIP_REPOSITORY = Symbol('TRIP_REPOSITORY');

export interface TripRepository {
  findTrip(id: string): Promise<Trip | null>;
  /** Activities of a trip in creation order. */
  listActivities(tripId: string): Promise<Activity[]>;
  addActivity(activity: Omit<Activity, 'id'>): Promise<Activity>;
}
