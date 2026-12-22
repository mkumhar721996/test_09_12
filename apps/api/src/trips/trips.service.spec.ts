import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TripsService } from './trips.service';

const trip = {
  id: 't1',
  name: 'Paris',
  days: [
    { id: '2027-03-01', label: 'Day 1' },
    { id: '2027-03-02', label: 'Day 2' },
  ],
};

describe('TripsService > addActivity', () => {
  let service: TripsService;
  beforeEach(() => {
    service = new TripsService(new InMemoryTripRepository([trip]));
  });

  it('lists the activity under the chosen day', async () => {
    const created = await service.addActivity('t1', { name: 'Louvre', day: '2027-03-02', time: '09:00' });
    expect(created).toEqual(expect.objectContaining({ tripId: 't1', name: 'Louvre' }));
    const { days } = await service.getTrip('t1');
    expect(days[1].activities).toContainEqual(expect.objectContaining({ name: 'Louvre', time: '09:00' }));
    expect(days[0].activities).toEqual([]);
  });

  it('lists both activities when two share a time on one day', async () => {
    const day = '2027-03-01';
    await service.addActivity('t1', { name: 'A', day, time: '09:00' });
    await service.addActivity('t1', { name: 'B', day, time: '09:00' });
    expect((await service.getTrip('t1')).days[0].activities.map((a) => a.name)).toEqual(['A', 'B']);
  });

  it('orders a day by time', async () => {
    const day = '2027-03-01';
    await service.addActivity('t1', { name: 'Late', day, time: '18:00' });
    await service.addActivity('t1', { name: 'Early', day, time: '08:30' });
    expect((await service.getTrip('t1')).days[0].activities.map((a) => a.name)).toEqual(['Early', 'Late']);
  });

  it.each([
    ['blank name', { name: '  ', day: '2027-03-01', time: '09:00' }],
    ['bad time', { name: 'A', day: '2027-03-01', time: '9am' }],
    ['unknown day', { name: 'A', day: '2027-04-01', time: '09:00' }],
  ])('rejects %s', async (_label, input) => {
    await expect(service.addActivity('t1', input)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown trip', async () => {
    await expect(service.addActivity('nope', { name: 'A', day: '2027-03-01', time: '09:00' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
