import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Actor } from '../auth/actor';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsRepository } from './organizations.repository';
import { OrganizationsService } from './organizations.service';

const actor: Actor = { userId: 'u1', role: 'wfc_admin' };

describe('OrganizationsController', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [OrganizationsController],
      providers: [
        OrganizationsService,
        {
          provide: OrganizationsRepository,
          useValue: {
            findDetailById: async (id: string) =>
              id === 'a'
                ? {
                    id: 'a',
                    name: 'Riverside Community Trust',
                    address: '14 Mill Lane, Leeds LS1 4AB',
                    admin: 'Priya Shah',
                    createdBy: 'WFC Admin',
                    createdAt: '2026-03-03',
                    fundraisingConsultantUserId: 'fc1',
                    fundraisingConsultant: { name: 'Daniel Ortiz', email: null, phone: '+44 113 000 0000' },
                  }
                : null,
          },
        },
      ],
    }).compile();
    app = mod.createNestApplication();
    // Stands in for the sign-in guard (STORY-046), which sets the actor.
    app.use((req: { actor?: Actor }, _res: unknown, next: () => void) => {
      req.actor = actor;
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /organizations/:id returns the detail shape (AC1)', async () => {
    const res = await request(app.getHttpServer()).get('/organizations/a').expect(200);
    expect(res.body).toEqual({
      id: 'a',
      name: 'Riverside Community Trust',
      address: '14 Mill Lane, Leeds LS1 4AB',
      admin: 'Priya Shah',
      createdBy: 'WFC Admin',
      createdAt: '2026-03-03',
      fundraisingConsultant: { name: 'Daniel Ortiz', email: null, phone: '+44 113 000 0000' },
    });
  });

  it('answers 404 for an unknown organization', () =>
    request(app.getHttpServer()).get('/organizations/unknown').expect(404));

  it('exposes no way to change the Fundraising Consultant (AC6)', async () => {
    for (const method of ['put', 'patch', 'post'] as const) {
      await request(app.getHttpServer())[method]('/organizations/a/fundraising-consultant').expect(404);
    }
  });
});
