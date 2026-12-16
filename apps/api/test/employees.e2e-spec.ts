import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { JWKS_RESOLVER } from '../src/auth/jwt-auth.guard';
import { EmployeesModule } from '../src/employees/employees.module';
import { EMPLOYEES_REPOSITORY, EmployeeRow } from '../src/employees/employees.repository';

const ISSUER = 'https://example.okta.test/oauth2/default';
const AUDIENCE = 'api://hr';

describe('Employees (e2e)', () => {
  let app: INestApplication;
  let tokenFor: (sub: string) => Promise<string>;
  let row: EmployeeRow;

  beforeAll(async () => {
    process.env.OKTA_ISSUER = ISSUER;
    process.env.OKTA_AUDIENCE = AUDIENCE;
    const { privateKey, publicKey } = await generateKeyPair('RS256');
    tokenFor = (sub) =>
      new SignJWT({ tenant_id: 't1' })
        .setProtectedHeader({ alg: 'RS256' })
        .setSubject(sub)
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setExpirationTime('5m')
        .sign(privateKey);
    row = {
      id: 'emp-amara', name: 'Amara Okafor', employee_number: 'EMP-0412', job_title: 'Senior accountant',
      employment_type: 'Full-time, permanent', department: 'Finance', manager: null, start_date: '3 Mar 2021',
      location: 'Lagos office', work_email: 'amara.okafor@example.com', phone: '+234 802', personal_email: 'a@b.co', address: 'Lagos',
    };
    const fake = {
      findByOkta: async (_t: string, sub: string) => (sub === 'okta|amara' ? row : null),
      updateContact: async (_t: string, sub: string, c: { phone: string; personalEmail: string; address: string }) => {
        if (sub !== 'okta|amara') return null;
        row = { ...row, phone: c.phone, personal_email: c.personalEmail, address: c.address };
        return row;
      },
    };
    const mod = await Test.createTestingModule({ imports: [EmployeesModule] })
      .overrideProvider(EMPLOYEES_REPOSITORY).useValue(fake)
      .overrideProvider(JWKS_RESOLVER).useValue(async () => publicKey)
      .compile();
    app = mod.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  const auth = async () => ({ Authorization: `Bearer ${await tokenFor('okta|amara')}` });

  it('requires a token', () => request(app.getHttpServer()).get('/me/employee').expect(401));

  it('returns own record without pay, bank or tax data', async () => {
    const res = await request(app.getHttpServer()).get('/me/employee').set(await auth()).expect(200);
    expect(res.body.jobTitle).toBe('Senior accountant');
    expect(JSON.stringify(res.body)).not.toMatch(/salary|bank|tax/i);
  });

  it('answers the same 404 for another employee and an unknown id', async () => {
    const other = await request(app.getHttpServer()).get('/employees/emp-other').set(await auth()).expect(404);
    const unknown = await request(app.getHttpServer()).get('/employees/emp-unknown').set(await auth()).expect(404);
    expect(other.body).toEqual(unknown.body);
    expect(other.body.message).toBe('Employee record not found');
    await request(app.getHttpServer()).get('/employees/emp-amara').set(await auth()).expect(200);
  });

  it('saves contact changes and rejects anything else', async () => {
    const headers = await auth();
    await request(app.getHttpServer()).patch('/me/employee/contact').set(headers)
      .send({ phone: '+234 1', personalEmail: 'new@example.org', address: '1 High St' }).expect(200);
    const res = await request(app.getHttpServer()).get('/me/employee').set(headers).expect(200);
    expect(res.body.contact.phone).toBe('+234 1');
    await request(app.getHttpServer()).patch('/me/employee/contact').set(headers).send({ salary: '1' }).expect(400);
    await request(app.getHttpServer()).patch('/me/employee/contact').set(headers)
      .send({ phone: '1', personalEmail: 'bad', address: 'x' }).expect(400);
  });
});
