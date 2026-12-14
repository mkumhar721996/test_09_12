import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TripsModule } from './trips.module';

describe('TripsController', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [TripsModule] }).compile();
    app = mod.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /trips/lisbon-porto returns the trip', async () => {
    const res = await request(app.getHttpServer()).get('/trips/lisbon-porto').expect(200);
    expect(res.body.name).toBe('Lisbon and Porto');
    expect(res.body.days).toHaveLength(4);
    expect(res.body.days[0].activities[0]).toEqual(
      expect.objectContaining({ id: 'TRIP-101', kind: 'Flight', done: true }),
    );
  });

  it('GET /trips/nope returns 404', () =>
    request(app.getHttpServer()).get('/trips/nope').expect(404));

  it('POST creates an activity (201) and rejects an empty name (400)', async () => {
    const res = await request(app.getHttpServer())
      .post('/trips/lisbon-porto/activities')
      .send({ name: 'Tram 28', dayIndex: 1, time: '10:00', kind: 'Sight' })
      .expect(201);
    expect(res.body.name).toBe('Tram 28');
    await request(app.getHttpServer())
      .post('/trips/lisbon-porto/activities')
      .send({ name: '', dayIndex: 1, time: '10:00', kind: 'Sight' })
      .expect(400);
  });
});
