import { IdentityProvider, SignInResult } from './identity-provider';

const OKTA_AUTHENTICATION_FAILED = 'E0000004';
const NOT_APPROVED_STATUSES = ['STAGED', 'PROVISIONED'];
const VERIFICATION_STATUSES = ['MFA_REQUIRED', 'MFA_ENROLL', 'MFA_CHALLENGE'];
const REQUEST_TIMEOUT_MS = 8000;

export class OktaIdentityProvider implements IdentityProvider {
  private readonly orgUrl: string;

  constructor(orgUrl: string | undefined = process.env.OKTA_ORG_URL) {
    if (!orgUrl) {
      throw new Error('OKTA_ORG_URL must be set');
    }
    this.orgUrl = orgUrl.replace(/\/+$/, '');
  }

  async authenticate(email: string, password: string): Promise<SignInResult> {
    const res = await fetch(`${this.orgUrl}/api/v1/authn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username: email, password }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const body = (await res.json().catch(() => ({}))) as { status?: string; errorCode?: string };

    if (body.status === 'SUCCESS' || body.status === 'PASSWORD_WARN') return 'signed-in';
    if (body.status === 'PASSWORD_EXPIRED') return 'password-expired';
    if (body.status && VERIFICATION_STATUSES.includes(body.status)) return 'verification-required';
    if (body.status === 'LOCKED_OUT') return 'locked';
    if (body.status && NOT_APPROVED_STATUSES.includes(body.status)) return 'not-approved';
    if (body.errorCode === OKTA_AUTHENTICATION_FAILED) return 'invalid-credentials';
    throw new Error(`Okta sign-in failed with HTTP ${res.status}`);
  }
}
