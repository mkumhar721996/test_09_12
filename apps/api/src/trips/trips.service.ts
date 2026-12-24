import { randomUUID } from 'node:crypto';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { TRIP_REPOSITORY } from './trip.repository';
import { ACTIVITY_KINDS, Activity, NewActivityInput, NewTripInput, Trip, TripRepository } from './trip.types';

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isNonNegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

@Injectable()
export class TripsService {
  constructor(@Inject(TRIP_REPOSITORY) private readonly repository: TripRepository) {}

  async create(input: NewTripInput): Promise<Trip> {
    if (!isNonEmptyString(input?.name)) throw new BadRequestException('Trip name is required');
    if (!isNonNegative(input.budget)) throw new BadRequestException('Budget must be a non-negative number');
    if (!isNonNegative(input.spent)) throw new BadRequestException('Spent must be a non-negative number');
    if (!Array.isArray(input.days)) throw new BadRequestException('Days must be a list');
    for (const day of input.days) {
      if (!isNonEmptyString(day?.label) || !isNonEmptyString(day.date)) {
        throw new BadRequestException('Each day needs a label and a date');
      }
    }
    return this.repository.create({
      id: randomUUID(),
      name: input.name.trim(),
      dates: input.dates ?? '',
      travellers: Array.isArray(input.travellers) ? input.travellers : [],
      budget: input.budget,
      spent: input.spent,
      days: input.days.map((day) => ({
        label: day.label,
        date: day.date,
        activities: (day.activities ?? []).map((activity) => ({ ...activity, id: randomUUID() })),
      })),
    });
  }

  async get(id: string): Promise<Trip> {
    const trip = await this.repository.findById(id);
    if (!trip) throw new NotFoundException(`Trip ${id} not found`);
    return trip;
  }

  async addActivity(id: string, input: NewActivityInput): Promise<Activity> {
    const trip = await this.get(id);
    const title = typeof input?.title === 'string' ? input.title.trim() : '';
    if (!title) throw new BadRequestException('Activity name is required');
    if (!Number.isInteger(input.dayIndex) || !trip.days[input.dayIndex]) {
      throw new BadRequestException('Unknown day');
    }
    if (!ACTIVITY_KINDS.includes(input.kind)) throw new BadRequestException('Unknown activity type');
    const activity: Activity = {
      id: randomUUID(),
      title,
      time: typeof input.time === 'string' ? input.time : '',
      kind: input.kind,
      cost: 0,
      done: false,
    };
    const saved = await this.repository.addActivity(id, input.dayIndex, activity);
    if (!saved) throw new NotFoundException(`Trip ${id} not found`);
    return saved;
  }
}
