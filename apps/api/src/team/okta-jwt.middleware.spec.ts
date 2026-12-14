import { generateKeyPairSync, sign } from 'crypto';
import { OktaJwtMiddleware } from './okta-jwt.middleware';
import { Principal } from './principal';

const issuer = 'https://example.okta.com/oauth2/default';
const audience = 'api://hr';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' };

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
function token(claims: object = {}, key = privateKey) {
  const body = {
    iss: issuer,
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 60,
    sub: 'm1',
    tenant_id: 't1',
    roles: ['manager'],
    ...claims,
  };
  const signingInput = `${encode({ alg: 'RS256', kid: 'k1' })}.${encode(body)}`;
  return `${signingInput}.${sign('RSA-SHA256', Buffer.from(signingInput), key).toString('base64url')}`;
}

async function principalFor(authorization?: string) {
  const req: { headers: Record<string, string | undefined>; principal?: Principal } = { headers: { authorization } };
  await new OktaJwtMiddleware().use(req, undefined, () => undefined);
  return req.principal;
}

describe('OktaJwtMiddleware', () => {
  beforeEach(() => {
    process.env.OKTA_ISSUER = issuer;
    process.env.OKTA_AUDIENCE = audience;
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ keys: [jwk] }) }) as never;
  });

  it('sets the principal from a valid token', async () => {
    expect(await principalFor(`Bearer ${token()}`)).toEqual({ sub: 'm1', tenantId: 't1', roles: ['manager'] });
  });

  it('leaves the principal unset without a token', async () => {
    expect(await principalFor()).toBeUndefined();
  });

  it('rejects a token signed with another key', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    expect(await principalFor(`Bearer ${token({}, other)}`)).toBeUndefined();
  });

  it('rejects an expired token, a wrong audience and a wrong issuer', async () => {
    expect(await principalFor(`Bearer ${token({ exp: 1 })}`)).toBeUndefined();
    expect(await principalFor(`Bearer ${token({ aud: 'other' })}`)).toBeUndefined();
    expect(await principalFor(`Bearer ${token({ iss: 'https://evil.example' })}`)).toBeUndefined();
  });
});
