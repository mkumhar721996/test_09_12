import { AuthService } from './auth.service';
import { IdentityProvider, SignInResult } from './identity-provider';

function setup(result: SignInResult) {
  const fake: IdentityProvider = { authenticate: jest.fn().mockResolvedValue(result) };
  return { fake, service: new AuthService(fake) };
}

describe('AuthService', () => {
  it('signs in and normalises the email (AC1)', async () => {
    const { fake, service } = setup('signed-in');
    expect(await service.signIn('A@Example.com ', 'pw')).toEqual({ status: 'signed-in' });
    expect(fake.authenticate).toHaveBeenCalledWith('a@example.com', 'pw');
  });

  it('rejects an invalid email without calling the provider (AC2)', async () => {
    const { fake, service } = setup('signed-in');
    await expect(service.signIn('amara@example', 'pw')).rejects.toMatchObject({
      response: { code: 'invalid_email' },
      status: 400,
    });
    expect(fake.authenticate).not.toHaveBeenCalled();
  });

  it('rejects non-string input as an invalid email', async () => {
    const { service } = setup('signed-in');
    await expect(service.signIn(undefined as never, 'pw')).rejects.toMatchObject({ status: 400 });
  });

  it('returns 401 for wrong details (AC3)', async () => {
    const { service } = setup('invalid-credentials');
    await expect(service.signIn('a@example.com', 'x')).rejects.toMatchObject({
      status: 401,
      response: { code: 'invalid_credentials' },
    });
  });

  it('returns 403 when not approved (AC5)', async () => {
    const { service } = setup('not-approved');
    await expect(service.signIn('a@example.com', 'pw')).rejects.toMatchObject({
      status: 403,
      response: { code: 'not_approved' },
    });
  });

  it('returns 423 when locked (AC7)', async () => {
    const { service } = setup('locked');
    await expect(service.signIn('a@example.com', 'pw')).rejects.toMatchObject({
      status: 423,
      response: { code: 'locked' },
    });
  });

  it('returns 409 with a distinct code when the password has expired', async () => {
    const { service } = setup('password-expired');
    await expect(service.signIn('a@example.com', 'pw')).rejects.toMatchObject({
      status: 409,
      response: { code: 'password_expired' },
    });
  });

  it('returns 409 with a distinct code when extra verification is required', async () => {
    const { service } = setup('verification-required');
    await expect(service.signIn('a@example.com', 'pw')).rejects.toMatchObject({
      status: 409,
      response: { code: 'verification_required' },
    });
  });

  it('returns 503 when the provider fails', async () => {
    const fake: IdentityProvider = { authenticate: jest.fn().mockRejectedValue(new Error('down')) };
    await expect(new AuthService(fake).signIn('a@example.com', 'pw')).rejects.toMatchObject({
      status: 503,
      response: { code: 'unavailable' },
    });
  });
});
