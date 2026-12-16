import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TOKEN_VERIFIER } from '../src/auth/auth.guard';
import { ORGANIZATIONS_REPOSITORY } from '../src/organizations/organizations.repository';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verify: async () => ({}) })
      .overrideProvider(ORGANIZATIONS_REPOSITORY)
      .useValue({ listFor: async () => [] })
      .compile();
    app = mod.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /health', () =>
    request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' }));
});
