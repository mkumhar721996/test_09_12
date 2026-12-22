import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { InMemoryTripRepository } from './in-memory-trip.repository';
import { TRIP_REPOSITORY } from './trip.repository';
import { Trip } from './trip.types';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

const trip = (id: string, destination: string, ownerId = 'U1'): Trip => ({
  id,
  tenantId: 'T1',
  ownerId,
  destination,
  startDate: '2028-07-05',
  endDate: '2028-07-10',
  activities: [{ id: 'a1', date: '2028-07-05', time: '09:30', name: 'Louvre' }],
});

describe('TripsController', () => {
  let app: INestApplication;
  let user: { sub?: string; tenantId?: string } | undefined;

  beforeEach(async () => {
    user = undefined;
    const moduleRef = await Test.createTestingModule({
      controllers: [TripsController],
      providers: [
        TripsService,
        {
          provide: TRIP_REPOSITORY,
          useValue: new InMemoryTripRepository([trip('trip-1', 'Paris, France'), trip('trip-2', 'Rome, Italy', 'U2')]),
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      if (user) req.user = user;
      next();
    });
    await app.init();
  });

  afterEach(() => app.close());

  it('rejects a list request with no user', async () => {
    await request(app.getHttpServer()).get('/trips').expect(401);
  });

  it('rejects a user with no tenant', async () => {
    user = { sub: 'U1' };
    await request(app.getHttpServer()).get('/trips').expect(401);
  });

  it("lists the user's trips only", async () => {
    user = { sub: 'U1', tenantId: 'T1' };
    const res = await request(app.getHttpServer()).get('/trips').expect(200);
    expect(res.body.map((t: { destination: string }) => t.destination)).toEqual(['Paris, France']);
  });

  it('answers 404 for an unknown trip and for another user\'s trip', async () => {
    user = { sub: 'U1', tenantId: 'T1' };
    await request(app.getHttpServer()).get('/trips/NOPE').expect(404);
    await request(app.getHttpServer()).get('/trips/trip-2').expect(404);
  });

  it('returns the trip with one entry per day', async () => {
    user = { sub: 'U1', tenantId: 'T1' };
    const res = await request(app.getHttpServer()).get('/trips/trip-1').expect(200);
    expect(res.body.destination).toBe('Paris, France');
    expect(res.body.days).toHaveLength(6);
  });
});
