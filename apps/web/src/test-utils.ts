import { vi } from 'vitest'
import type { AuthClient, Session } from './auth/authClient'

export const session: Session = { accessToken: 'tok', name: 'Maya Okafor', role: 'org_admin', organizationId: 'A' }

export function fakeClient(over: Partial<AuthClient> = {}): AuthClient {
  return {
    signInWithOkta: vi.fn().mockResolvedValue(undefined),
    signInWithPassword: vi.fn().mockResolvedValue(session),
    completeRedirect: vi.fn().mockResolvedValue(session),
    currentSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
    ...over,
  }
}
