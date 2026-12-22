import { NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { Trip } from './trip.types';
import { TripsService } from './trips.service';

const u1: AuthUser = { sub: 'U1', tenantId: 'T1', roles: [] };
const u2: AuthUser = { sub: 'U2', tenantId: 'T1', roles: [] };

const paris: Trip = {
  id: 'trip-1',
  tenantId: 'T1',
  ownerId: 'U1',
  destination: 'Paris, France',
  startDate: '2028-07-05',
  endDate: '2028-07-10',
  activities: [
    { id: 'a2', date: '2028-07-05', time: '13:00', name: 'Lunch at Le Marais' },
    { id: 'a1', date: '2028-07-05', time: '09:30', name: 'Louvre' },
  ],
};
const tokyo: Trip = { ...paris, id: 'trip-2', destination: 'Tokyo, Japan', startDate: '2028-07-12', endDate: '2028-07-19', activities: [] };
const others: Trip[] = [
  { ...paris, id: 'trip-3', ownerId: 'U2', destination: 'Rome, Italy' },
  { ...paris, id: 'trip-4', tenantId: 'T2', destination: 'Oslo, Norway' },
];

const serviceWith = (trips: Trip[]) => new TripsService(new InMemoryTripRepository(trips));

describe('TripsService > list', () => {
  it("lists only the user's trips, by start date", async () => {
    const service = serviceWith([tokyo, ...others, paris]);
    expect((await service.list(u1)).map((t) => t.destination)).toEqual(['Paris, France', 'Tokyo, Japan']);
  });

  it('gives an empty list when there are no trips', async () => {
    expect(await serviceWith([]).list(u1)).toEqual([]);
  });

  it('summarises dates and day count', async () => {
    expect((await serviceWith([paris]).list(u1))[0]).toEqual({
      id: 'trip-1',
      destination: 'Paris, France',
      startDate: '2028-07-05',
      endDate: '2028-07-10',
      dayCount: 6,
    });
  });
});

describe('TripsService > get', () => {
  it('builds one day per date, with activities sorted by time', async () => {
    const detail = await serviceWith([paris]).get(u1, 'trip-1');
    expect(detail.destination).toBe('Paris, France');
    expect(detail.days.length).toBe(6);
    expect(detail.days[0]).toEqual({
      dayNumber: 1,
      date: '2028-07-05',
      activities: [paris.activities[1], paris.activities[0]],
    });
    expect(detail.days[5]).toEqual({ dayNumber: 6, date: '2028-07-10', activities: [] });
  });

  it("answers not found for another user's trip", async () => {
    await expect(serviceWith([paris]).get(u2, 'trip-1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('answers not found for an unknown id', async () => {
    await expect(serviceWith([paris]).get(u1, 'NOPE')).rejects.toBeInstanceOf(NotFoundException);
  });
});
