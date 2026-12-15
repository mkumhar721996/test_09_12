import { Test } from '@nestjs/testing';
import { ConsoleLogger, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { IDENTITY_PROVIDER, IdentityProvider } from '../src/auth/identity-provider';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const logged: string[] = [];

  beforeAll(async () => {
    process.env.OKTA_ORG_URL = 'https://example.okta.test';
    const fake: IdentityProvider = {
      authenticate: async (_email, password) =>
        password === 'correct-horse-42' ? 'signed-in' : 'invalid-credentials',
    };
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(IDENTITY_PROVIDER)
      .useValue(fake)
      .compile();
    app = mod.createNestApplication();
    const capture = (...args: unknown[]) => logged.push(args.join(' '));
    const logger = new ConsoleLogger();
    for (const level of ['log', 'error', 'warn', 'debug', 'verbose'] as const) {
      jest.spyOn(logger, level).mockImplementation(capture);
    }
    app.useLogger(logger);
    await app.init();
  });

  afterAll(() => app.close());

  it('lets a customer retry after wrong details (AC4, AC6)', async () => {
    const server = app.getHttpServer();
    await request(server)
      .post('/auth/sign-in')
      .send({ email: 'a@example.com', password: 'nope' })
      .expect(401)
      .expect({ code: 'invalid_credentials' });
    const res = await request(server)
      .post('/auth/sign-in')
      .send({ email: 'a@example.com', password: 'correct-horse-42' })
      .expect(200);
    expect(res.body).toEqual({ status: 'signed-in' });
    expect(Object.keys(res.body)).not.toContain('otp');
    expect(logged.join('\n')).not.toContain('correct-horse-42');
  });

  it('returns 400 for an invalid email (AC2)', () =>
    request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'amara@example', password: 'x' })
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('invalid_email')));
});
