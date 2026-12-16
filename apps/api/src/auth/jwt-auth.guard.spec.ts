import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { generateKeyPair, SignJWT } from 'jose';
import { JwtAuthGuard } from './jwt-auth.guard';

const ISSUER = 'https://example.okta.test/oauth2/default';
const AUDIENCE = 'api://hr';

async function setup() {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const sign = (claims: Record<string, unknown> = { tenant_id: 't1' }, o: { iss?: string; aud?: string; exp?: string } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256' })
      .setSubject('okta|amara')
      .setIssuer(o.iss ?? ISSUER)
      .setAudience(o.aud ?? AUDIENCE)
      .setExpirationTime(o.exp ?? '5m')
      .sign(privateKey);
  const guard = new JwtAuthGuard((async () => publicKey) as never);
  const run = (token?: string) => {
    const req: { headers: Record<string, string>; user?: unknown } = {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    };
    const ctx = { switchToHttp: () => ({ getRequest: () => req }) } as ExecutionContext;
    return guard.canActivate(ctx).then((ok) => ({ ok, req }));
  };
  return { sign, run };
}

describe('JwtAuthGuard', () => {
  beforeEach(() => {
    process.env.OKTA_ISSUER = ISSUER;
    process.env.OKTA_AUDIENCE = AUDIENCE;
    delete process.env.TENANT_CLAIM;
  });

  it('attaches subject and tenant from a valid token', async () => {
    const { sign, run } = await setup();
    const { ok, req } = await run(await sign());
    expect(ok).toBe(true);
    expect(req.user).toEqual({ subject: 'okta|amara', tenantId: 't1' });
  });

  it('rejects a missing token', async () => {
    const { run } = await setup();
    await expect(run()).rejects.toThrow(UnauthorizedException);
  });

  it('rejects expired, wrong issuer, wrong audience and missing tenant', async () => {
    const { sign, run } = await setup();
    await expect(run(await sign({ tenant_id: 't1' }, { exp: '-1m' }))).rejects.toThrow(UnauthorizedException);
    await expect(run(await sign({ tenant_id: 't1' }, { iss: 'https://evil.test' }))).rejects.toThrow(UnauthorizedException);
    await expect(run(await sign({ tenant_id: 't1' }, { aud: 'other' }))).rejects.toThrow(UnauthorizedException);
    await expect(run(await sign({}))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects everything while OKTA_ISSUER is unset', async () => {
    const { sign, run } = await setup();
    const token = await sign();
    delete process.env.OKTA_ISSUER;
    await expect(run(token)).rejects.toThrow(UnauthorizedException);
  });
});
