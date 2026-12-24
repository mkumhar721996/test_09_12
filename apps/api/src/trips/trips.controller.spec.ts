import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TRIP_REPOSITORY } from './trip.repository';
import { Activity, Trip } from './trip.types';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

const activity = (id: string, title: string, kind: Activity['kind'], cost = 0): Activity => ({
  id,
  title,
  time: '10:00',
  kind,
  cost,
  done: false,
});

const seed: Trip = {
  id: 'TRIP-1',
  name: 'Lisbon and Porto',
  dates: '12–16 May',
  travellers: ['Amara Okafor', 'Tomás Ribeiro'],
  budget: 1850,
  spent: 1240,
  days: [
    { label: 'Day 1', date: 'Tue 12 May', activities: [activity('A1', 'Walk through Alfama', 'Sight')] },
    { label: 'Day 2', date: 'Wed 13 May', activities: [activity('A2', 'Belém Tower and pastéis de Belém', 'Sight', 22)] },
    { label: 'Day 3', date: 'Thu 14 May', activities: [] },
    { label: 'Day 4', date: 'Fri 15 May', activities: [] },
  ],
};

async function makeApp(trips: Trip[]): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: [TripsController],
    providers: [TripsService, { provide: TRIP_REPOSITORY, useValue: new InMemoryTripRepository(trips) }],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

describe('TripsController', () => {
  let app: INestApplication;

  afterEach(() => app.close());

  describe('with a seeded trip', () => {
    beforeEach(async () => {
      app = await makeApp([seed]);
    });

    it('returns the trip with its four days, budget and spent', async () => {
      const res = await request(app.getHttpServer()).get('/trips/TRIP-1').expect(200);
      expect(res.body.days).toHaveLength(4);
      expect(res.body.days[1].activities.map((a: { title: string }) => a.title)).toEqual([
        'Belém Tower and pastéis de Belém',
      ]);
      expect(res.body.budget).toBe(1850);
      expect(res.body.spent).toBe(1240);
      await request(app.getHttpServer()).get('/trips/NOPE').expect(404);
    });

    it('adds an activity to a day', async () => {
      const created = await request(app.getHttpServer())
        .post('/trips/TRIP-1/activities')
        .send({ title: ' Fado ', dayIndex: 1, time: '19:00', kind: 'Food' })
        .expect(201);
      expect(created.body).toMatchObject({ title: 'Fado', time: '19:00', kind: 'Food', cost: 0, done: false });
      const trip = await request(app.getHttpServer()).get('/trips/TRIP-1');
      expect(trip.body.days[1].activities.at(-1).title).toBe('Fado');
      await request(app.getHttpServer())
        .post('/trips/TRIP-1/activities')
        .send({ title: '  ', dayIndex: 1, time: '10:00', kind: 'Sight' })
        .expect(400);
      await request(app.getHttpServer())
        .post('/trips/TRIP-1/activities')
        .send({ title: 'x', dayIndex: 9, time: '10:00', kind: 'Sight' })
        .expect(400);
    });

    it('answers 404 when adding to an unknown trip', async () => {
      await request(app.getHttpServer())
        .post('/trips/NOPE/activities')
        .send({ title: 'x', dayIndex: 0, time: '10:00', kind: 'Sight' })
        .expect(404);
    });
  });

  describe('with an empty repository', () => {
    beforeEach(async () => {
      app = await makeApp([]);
    });

    it('reads back a saved trip with its own activities', async () => {
      const { id: _id, ...newTrip } = seed;
      await request(app.getHttpServer()).get('/trips/T1').expect(404);
      const saved = await request(app.getHttpServer()).post('/trips').send(newTrip).expect(201);
      const got = await request(app.getHttpServer()).get(`/trips/${saved.body.id}`).expect(200);
      expect(got.body.days[0].activities[0].title).toBe(newTrip.days[0].activities[0].title);
      await request(app.getHttpServer()).post('/trips').send({ ...newTrip, name: '' }).expect(400);
      await request(app.getHttpServer()).post('/trips').send({ ...newTrip, budget: -1 }).expect(400);
    });
  });
});
