import { OktaIdentityProvider } from './okta-identity-provider';

const ORG = 'https://example.okta.test';

function respond(status: number, body: unknown) {
  global.fetch = jest.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  }) as never;
}

describe('OktaIdentityProvider', () => {
  const provider = new OktaIdentityProvider(ORG);

  it('maps SUCCESS to signed-in and sends the password only in the body', async () => {
    respond(200, { status: 'SUCCESS' });
    expect(await provider.authenticate('a@example.com', 'secret-pw')).toBe('signed-in');
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${ORG}/api/v1/authn`);
    expect(url).not.toContain('secret-pw');
    expect(JSON.parse(init.body)).toEqual({ username: 'a@example.com', password: 'secret-pw' });
  });

  it('maps E0000004 to invalid-credentials', async () => {
    respond(401, { errorCode: 'E0000004' });
    expect(await provider.authenticate('a@example.com', 'x')).toBe('invalid-credentials');
  });

  it('maps LOCKED_OUT to locked', async () => {
    respond(200, { status: 'LOCKED_OUT' });
    expect(await provider.authenticate('a@example.com', 'x')).toBe('locked');
  });

  it('maps a user that is not ACTIVE to not-approved', async () => {
    respond(200, { status: 'PROVISIONED' });
    expect(await provider.authenticate('a@example.com', 'x')).toBe('not-approved');
    respond(200, { status: 'STAGED' });
    expect(await provider.authenticate('a@example.com', 'x')).toBe('not-approved');
  });

  it('rejects on an unexpected failure', async () => {
    respond(500, {});
    await expect(provider.authenticate('a@example.com', 'x')).rejects.toThrow();
  });

  it('fails fast without an org url', () => {
    expect(() => new OktaIdentityProvider(undefined)).toThrow('OKTA_ORG_URL');
  });
});
