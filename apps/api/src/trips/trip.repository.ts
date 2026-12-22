import { Trip } from './trip.types';

/** Tenant and owner are parameters of every read so tenant isolation (ADR-0015) cannot be forgotten. */
export interface TripRepository {
  listForUser(tenantId: string, ownerId: string): Promise<Trip[]>;
  findForUser(tenantId: string, ownerId: string, id: string): Promise<Trip | null>;
}

export const TRIP_REPOSITORY = Symbol('TRIP_REPOSITORY');
