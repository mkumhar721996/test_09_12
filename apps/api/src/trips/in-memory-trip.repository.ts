import { Injectable } from '@nestjs/common';
import { TripRepository } from './trip.repository';
import { Trip } from './trip.types';

/** Placeholder until the PostgreSQL implementation lands; not durable. Ships empty. */
@Injectable()
export class InMemoryTripRepository implements TripRepository {
  constructor(private readonly trips: Trip[] = []) {}

  async listForUser(tenantId: string, ownerId: string): Promise<Trip[]> {
    return this.trips.filter((t) => t.tenantId === tenantId && t.ownerId === ownerId);
  }

  async findForUser(tenantId: string, ownerId: string, id: string): Promise<Trip | null> {
    return (await this.listForUser(tenantId, ownerId)).find((t) => t.id === id) ?? null;
  }
}
