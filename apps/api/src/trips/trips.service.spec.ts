import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { Trip } from './trip.types';
import { TripsService } from './trips.service';

const seed: Trip = {
  id: 'TRIP-1',
  name: 'Lisbon and Porto',
  dates: '12–16 May',
  travellers: ['Amara Okafor'],
  budget: 1850,
  spent: 1240,
  days: [
    { label: 'Day 1', date: 'Tue 12 May', activities: [] },
    { label: 'Day 2', date: 'Wed 13 May', activities: [] },
  ],
};

describe('TripsService', () => {
  let repo: InMemoryTripRepository;
  let service: TripsService;

  beforeEach(() => {
    repo = new InMemoryTripRepository([seed]);
    service = new TripsService(repo);
  });

  it('throws NotFoundException for an unknown id', async () => {
    await expect(service.get('NOPE')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an unknown kind and persists nothing', async () => {
    await expect(
      service.addActivity('TRIP-1', { title: 'x', dayIndex: 0, time: '10:00', kind: 'Spa' as never }),
    ).rejects.toBeInstanceOf(BadRequestException);
    const trip = await repo.findById('TRIP-1');
    expect(trip?.days[0].activities).toHaveLength(0);
  });

  it('rejects an empty title and an unknown day', async () => {
    await expect(
      service.addActivity('TRIP-1', { title: '  ', dayIndex: 0, time: '10:00', kind: 'Sight' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.addActivity('TRIP-1', { title: 'x', dayIndex: 5, time: '10:00', kind: 'Sight' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  describe('create activity validation', () => {
    const base = { name: 'T', dates: '', travellers: [], budget: 1, spent: 0 };
    const withActivities = (activities: unknown) =>
      ({ ...base, days: [{ label: 'Day 1', date: 'Mon', activities }] }) as never;

    it('rejects a non-array activities value', async () => {
      await expect(service.create(withActivities('nope'))).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an invalid kind, title or cost', async () => {
      const ok = { title: 'x', time: '10:00', kind: 'Sight', cost: 1, done: false };
      await expect(service.create(withActivities([{ ...ok, kind: 'Spa' }]))).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.create(withActivities([{ ...ok, title: ' ' }]))).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.create(withActivities([{ ...ok, cost: 'free' }]))).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.create(withActivities([null]))).rejects.toBeInstanceOf(BadRequestException);
    });

    it('copies only known activity fields', async () => {
      const trip = await service.create(
        withActivities([{ title: ' x ', time: '10:00', kind: 'Sight', cost: 5, done: true, evil: 1, id: 'mine' }]),
      );
      const stored = trip.days[0].activities[0];
      expect(stored).toEqual({ id: expect.any(String), title: 'x', time: '10:00', kind: 'Sight', cost: 5, done: true });
      expect(stored.id).not.toBe('mine');
    });
  });

  it('adds a trimmed activity with cost 0 and done false', async () => {
    const activity = await service.addActivity('TRIP-1', { title: ' Fado ', dayIndex: 1, time: '19:00', kind: 'Food' });
    expect(activity).toMatchObject({ title: 'Fado', cost: 0, done: false });
    expect(activity.id).toBeTruthy();
  });
});
