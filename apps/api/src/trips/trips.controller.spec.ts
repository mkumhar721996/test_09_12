import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { RolesGuard } from '../auth/roles.guard';
import { InMemoryTripsRepository } from './in-memory-trips.repository';
import { Trip } from './trip.types';
import { TripsController } from './trips.controller';
import { TRIPS_REPOSITORY } from './trips.repository';
import { TripsService } from './trips.service';

const tripId = '22222222-2222-2222-2222-222222222222';
const activityId = '33333333-3333-3333-3333-333333333333';
const trip: Trip = {
  id: tripId,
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
        { id: activityId, dayIndex: 0, time: '16:00', title: 'Walk', kind: 'Sight', costEur: 0, done: false },
      ],
    },
    { index: 1, label: 'Day 2', date: 'Wed 13 May', activities: [] },
  ],
};
const asTenant = (tenantId: string) => JSON.stringify({ sub: 'Amara Okafor', tenantId, roles: ['Reporter'] });

describe('TripsController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const repo = new InMemoryTripsRepository();
    repo.seed('tenant-a', trip);
    const mod = await Test.createTestingModule({
      controllers: [TripsController],
      providers: [TripsService, RolesGuard, { provide: TRIPS_REPOSITORY, useValue: repo }],
    }).compile();
    app = mod.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const header = req.header('x-test-user');
      if (header) (req as Request & { user?: unknown }).user = JSON.parse(header);
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  const http = (tenant = 'tenant-a') => ({
    get: (url: string) => request(app.getHttpServer()).get(url).set('x-test-user', asTenant(tenant)),
    post: (url: string) => request(app.getHttpServer()).post(url).set('x-test-user', asTenant(tenant)),
    patch: (url: string) => request(app.getHttpServer()).patch(url).set('x-test-user', asTenant(tenant)),
  });

  it('adds an activity that a fresh GET shows in its day (AC 23)', async () => {
    const body = { dayIndex: 1, title: 'Fado dinner', time: '20:30', kind: 'Food' };
    const created = await http().post(`/trips/${tripId}/activities`).send(body).expect(201);
    expect(created.body).toMatchObject({ title: 'Fado dinner', dayIndex: 1, done: false });
    const res = await http().get(`/trips/${tripId}`).expect(200);
    expect(res.body.days[1].activities.map((a: { title: string }) => a.title)).toEqual(['Fado dinner']);
    expect(res.body).toMatchObject({ name: 'Lisbon and Porto', budget: 1850 });
  });

  it('keeps Done after it is set and after it is cleared (AC 35, 36)', async () => {
    const url = `/trips/${tripId}/activities/${activityId}`;
    await http().patch(url).send({ done: true }).expect(200);
    let res = await http().get(`/trips/${tripId}`);
    expect(res.body.days[0].activities[0].done).toBe(true);
    await http().patch(url).send({ done: false }).expect(200);
    res = await http().get(`/trips/${tripId}`);
    expect(res.body.days[0].activities[0].done).toBe(false);
  });

  it('answers 400 for an invalid activity', async () => {
    await http().post(`/trips/${tripId}/activities`).send({ dayIndex: 0, title: ' ', time: '10:00', kind: 'Food' }).expect(400);
  });

  it('answers 404 to another tenant and 401 without a user', async () => {
    await http('tenant-b').get(`/trips/${tripId}`).expect(404);
    await request(app.getHttpServer()).get(`/trips/${tripId}`).expect(401);
  });
});
