export type SignInOutcome =
  | 'signed_in'
  | 'invalid_email'
  | 'invalid_credentials'
  | 'not_approved'
  | 'locked'
  | 'action_required'
  | 'unavailable'

const OUTCOME_BY_STATUS: Record<number, SignInOutcome> = {
  200: 'signed_in',
  400: 'invalid_email',
  401: 'invalid_credentials',
  403: 'not_approved',
  409: 'action_required',
  423: 'locked',
}

export async function signIn(credentials: { email: string; password: string }): Promise<SignInOutcome> {
  try {
    const res = await fetch('/auth/sign-in', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    return OUTCOME_BY_STATUS[res.status] ?? 'unavailable'
  } catch {
    return 'unavailable'
  }
}
