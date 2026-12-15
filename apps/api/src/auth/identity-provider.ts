export type SignInResult =
  | 'signed-in'
  | 'invalid-credentials'
  | 'not-approved'
  | 'locked'
  | 'password-expired'
  | 'verification-required';

export interface IdentityProvider {
  authenticate(email: string, password: string): Promise<SignInResult>;
}

export const IDENTITY_PROVIDER = Symbol('IDENTITY_PROVIDER');
