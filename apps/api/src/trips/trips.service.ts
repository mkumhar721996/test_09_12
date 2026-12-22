import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { TRIP_REPOSITORY, TripRepository } from './trip.repository';
import { ItineraryDay, Trip, TripDetail, TripSummary } from './trip.types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Every ISO date from start to end inclusive; UTC arithmetic so daylight saving cannot skip a day. */
function datesBetween(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const end = Date.parse(endDate);
  for (let t = Date.parse(startDate); t <= end; t += DAY_MS) {
    dates.push(new Date(t).toISOString().slice(0, 10));
  }
  return dates;
}

function summarise(trip: Trip): TripSummary {
  return {
    id: trip.id,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    dayCount: datesBetween(trip.startDate, trip.endDate).length,
  };
}

@Injectable()
export class TripsService {
  constructor(@Inject(TRIP_REPOSITORY) private readonly trips: TripRepository) {}

  async list(user: AuthUser): Promise<TripSummary[]> {
    const trips = await this.trips.listForUser(user.tenantId, user.sub);
    return trips
      .slice()
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map(summarise);
  }

  async get(user: AuthUser, id: string): Promise<TripDetail> {
    const trip = await this.trips.findForUser(user.tenantId, user.sub, id);
    if (!trip) throw new NotFoundException();
    const days: ItineraryDay[] = datesBetween(trip.startDate, trip.endDate).map((date, i) => ({
      dayNumber: i + 1,
      date,
      activities: trip.activities.filter((a) => a.date === date).sort((a, b) => a.time.localeCompare(b.time)),
    }));
    return { ...summarise(trip), days };
  }
}
