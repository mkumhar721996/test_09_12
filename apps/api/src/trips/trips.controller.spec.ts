import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TRIP_REPOSITORY } from './trip.repository';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

const trip = { id: 't1', name: 'Paris', days: [{ id: '2027-03-01', label: 'Day 1' }] };
const valid = { name: 'Louvre', day: '2027-03-01', time: '09:00' };

describe('TripsController > POST activities', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TripsController],
      providers: [TripsService, { provide: TRIP_REPOSITORY, useValue: new InMemoryTripRepository([trip]) }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterEach(() => app.close());

  it('creates the activity (201)', async () => {
    const res = await request(app.getHttpServer()).post('/trips/t1/activities').send(valid).expect(201);
    expect(res.body).toEqual(expect.objectContaining({ tripId: 't1', ...valid }));
    const read = await request(app.getHttpServer()).get('/trips/t1').expect(200);
    expect(read.body.days[0].activities).toHaveLength(1);
  });

  it.each([
    ['blank name', { ...valid, name: ' ' }],
    ['bad time', { ...valid, time: '25:00' }],
    ['unknown day', { ...valid, day: '2030-01-01' }],
  ])('answers 400 for %s', async (_label, body) => {
    await request(app.getHttpServer()).post('/trips/t1/activities').send(body).expect(400);
  });

  it('answers 404 for an unknown trip', async () => {
    await request(app.getHttpServer()).post('/trips/nope/activities').send(valid).expect(404);
  });
});
