import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MAX_ACTIVITIES_PER_TRIP, MAX_NAME_LENGTH, TripsService } from './trips.service';

describe('TripsService', () => {
  let service: TripsService;

  beforeEach(() => {
    service = new TripsService();
  });

  it('returns the seeded Lisbon and Porto trip', () => {
    const trip = service.getTrip('lisbon-porto');
    expect(trip.name).toBe('Lisbon and Porto');
    expect(trip.days.map((d) => d.label)).toEqual(['Day 1', 'Day 2', 'Day 3', 'Day 4']);
    expect(trip.days.flatMap((d) => d.activities)).toHaveLength(9);
    expect(trip.spent).toBe(1240);
    expect(trip.budget).toBe(1850);
  });

  it('throws NotFound for an unknown trip', () => {
    expect(() => service.getTrip('nope')).toThrow(NotFoundException);
    expect(() =>
      service.addActivity('nope', { name: 'x', dayIndex: 0, time: '10:00', kind: 'Sight' }),
    ).toThrow(NotFoundException);
  });

  it('adds an activity to the chosen day', () => {
    const created = service.addActivity('lisbon-porto', {
      name: '  Tram 28 ',
      dayIndex: 1,
      time: '10:00',
      kind: 'Sight',
    });
    expect(created.name).toBe('Tram 28');
    expect(service.getTrip('lisbon-porto').days[1].activities.map((a) => a.name)).toContain(
      'Tram 28',
    );
  });

  it('rejects invalid input', () => {
    const ok = { name: 'x', dayIndex: 1, time: '10:00', kind: 'Sight' as const };
    expect(() => service.addActivity('lisbon-porto', { ...ok, name: '  ' })).toThrow(
      BadRequestException,
    );
    expect(() => service.addActivity('lisbon-porto', { ...ok, dayIndex: 9 })).toThrow(
      BadRequestException,
    );
    expect(() => service.addActivity('lisbon-porto', { ...ok, kind: 'Spa' as never })).toThrow(
      BadRequestException,
    );
  });

  it('bounds name length, time format and activities per trip', () => {
    const ok = { name: 'x', dayIndex: 1, time: '10:00', kind: 'Sight' as const };
    expect(() =>
      service.addActivity('lisbon-porto', { ...ok, name: 'a'.repeat(MAX_NAME_LENGTH + 1) }),
    ).toThrow(BadRequestException);
    expect(() => service.addActivity('lisbon-porto', { ...ok, time: 'x'.repeat(10000) })).toThrow(
      BadRequestException,
    );
    expect(() => service.addActivity('lisbon-porto', { ...ok, time: '25:00' })).toThrow(
      BadRequestException,
    );
    expect(service.addActivity('lisbon-porto', { ...ok, time: '' }).time).toBe('');

    const existing = service
      .getTrip('lisbon-porto')
      .days.reduce((n, d) => n + d.activities.length, 0);
    for (let i = existing; i < MAX_ACTIVITIES_PER_TRIP; i++) service.addActivity('lisbon-porto', ok);
    expect(() => service.addActivity('lisbon-porto', ok)).toThrow(BadRequestException);
  });
});
