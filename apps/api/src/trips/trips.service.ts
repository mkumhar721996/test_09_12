import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { TRIP_REPOSITORY, TripRepository } from './trip.repository';
import { Activity, AddActivityInput, Trip, TripWithActivities } from './trip.types';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

@Injectable()
export class TripsService {
  constructor(@Inject(TRIP_REPOSITORY) private readonly repository: TripRepository) {}

  private async findTrip(id: string): Promise<Trip> {
    const trip = await this.repository.findTrip(id);
    if (!trip) throw new NotFoundException(`Trip ${id} not found`);
    return trip;
  }

  /** Each day's activities ordered by time, then creation (the repository lists in creation order). */
  async getTrip(id: string): Promise<TripWithActivities> {
    const trip = await this.findTrip(id);
    const activities = await this.repository.listActivities(id);
    return {
      ...trip,
      days: trip.days.map((day) => ({
        ...day,
        activities: activities.filter((a) => a.day === day.id).sort((a, b) => a.time.localeCompare(b.time)),
      })),
    };
  }

  async addActivity(tripId: string, input: AddActivityInput): Promise<Activity> {
    const trip = await this.findTrip(tripId);
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    if (!name) throw new BadRequestException('Activity name is required');
    if (typeof input.time !== 'string' || !TIME_PATTERN.test(input.time)) {
      throw new BadRequestException('Time must be HH:MM');
    }
    if (!trip.days.some((d) => d.id === input.day)) throw new BadRequestException('Day is not a day of the trip');
    return this.repository.addActivity({ tripId, name, day: input.day, time: input.time });
  }
}
