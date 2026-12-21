import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InMemoryTripsRepository } from './in-memory-trips.repository';
import { Trip } from './trip.types';
import { TripsService } from './trips.service';

const tenant = 'tenant-a';
const trip: Trip = {
  id: 't1',
  name: 'Lisbon and Porto',
  dates: '12–16 May',
  travellers: ['Amara Okafor'],
  budget: 1850,
  days: [
    {
      index: 0,
      label: 'Day 1',
      date: 'Tue 12 May',
      activities: [
        { id: 'a1', dayIndex: 0, time: '16:00', title: 'Walk', kind: 'Sight', costEur: 0, done: false },
        { id: 'a2', dayIndex: 0, time: '10:00', title: 'Land', kind: 'Flight', costEur: 0, done: false },
      ],
    },
    { index: 1, label: 'Day 2', date: 'Wed 13 May', activities: [] },
  ],
};

describe('TripsService', () => {
  let service: TripsService;

  beforeEach(() => {
    const repo = new InMemoryTripsRepository();
    repo.seed(tenant, trip);
    service = new TripsService(repo);
  });

  it('returns activities sorted by time inside each day (AC 33)', async () => {
    const result = await service.getTrip(tenant, 't1');
    expect(result.days[0].activities.map((a) => a.time)).toEqual(['10:00', '16:00']);
  });

  it('keeps an added activity on a fresh read (AC 23)', async () => {
    const added = await service.addActivity(tenant, 't1', {
      dayIndex: 1,
      title: '  Fado  ',
      time: '20:30',
      kind: 'Food',
    });
    expect(added).toMatchObject({ title: 'Fado', dayIndex: 1, done: false });
    const fresh = await service.getTrip(tenant, 't1');
    expect(fresh.days[1].activities.map((a) => a.id)).toEqual([added.id]);
  });

  it('keeps Done on and off on a fresh read (AC 35, 36)', async () => {
    const doneOf = async () =>
      (await service.getTrip(tenant, 't1')).days[0].activities.find((a) => a.id === 'a1')?.done;
    await service.setDone(tenant, 't1', 'a1', true);
    expect(await doneOf()).toBe(true);
    await service.setDone(tenant, 't1', 'a1', false);
    expect(await doneOf()).toBe(false);
  });

  it.each([
    ['blank title', { dayIndex: 0, title: '   ', time: '10:00', kind: 'Sight' }],
    ['bad time', { dayIndex: 0, title: 'x', time: '25:00', kind: 'Sight' }],
    ['unknown kind', { dayIndex: 0, title: 'x', time: '10:00', kind: 'Spa' }],
    ['unknown day', { dayIndex: 7, title: 'x', time: '10:00', kind: 'Sight' }],
  ])('rejects %s with 400', async (_name, body) => {
    await expect(service.addActivity(tenant, 't1', body)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a non-boolean done with 400', async () => {
    await expect(service.setDone(tenant, 't1', 'a1', 'yes')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('hides another tenant’s trip and unknown activities with 404', async () => {
    await expect(service.getTrip('tenant-b', 't1')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.setDone(tenant, 't1', 'nope', true)).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.addActivity('tenant-b', 't1', { dayIndex: 0, title: 'x', time: '10:00', kind: 'Sight' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
