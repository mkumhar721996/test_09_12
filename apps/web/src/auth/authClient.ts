import { IdxStatus, OktaAuth } from '@okta/okta-auth-js'
import type { Tokens } from '@okta/okta-auth-js'

export type Role = 'wfc_admin' | 'fundraising_consultant' | 'org_admin' | 'org_staff'

export interface Session {
  accessToken: string
  name: string
  role: Role
  organizationId: string | null
}

export interface AuthClient {
  /** Redirects to Okta (authorization code + PKCE). */
  signInWithOkta(): Promise<void>
  /** Sends the credentials straight to Okta; rejects on failure. */
  signInWithPassword(username: string, password: string): Promise<Session>
  /** Handles the /login/callback return; rejects when the callback carries an error. */
  completeRedirect(): Promise<Session | null>
  currentSession(): Promise<Session | null>
  signOut(): Promise<void>
}

const ROLES: Role[] = ['wfc_admin', 'fundraising_consultant', 'org_admin', 'org_staff']

function toSession(tokens: Tokens): Session | null {
  const { accessToken, idToken } = tokens
  if (!accessToken) return null
  const claims = accessToken.claims as Record<string, unknown>
  const role = claims.wfc_role as Role
  if (!ROLES.includes(role)) throw new Error('Unknown role')
  const organizationId = typeof claims.org_id === 'string' ? claims.org_id : null
  const name = (idToken?.claims as Record<string, unknown> | undefined)?.name
  return {
    accessToken: accessToken.accessToken,
    name: typeof name === 'string' ? name : String(claims.sub ?? ''),
    role,
    organizationId,
  }
}

export function createOktaAuthClient(cfg: { issuer: string; clientId: string; redirectUri: string }): AuthClient {
  const okta = new OktaAuth({
    issuer: cfg.issuer,
    clientId: cfg.clientId,
    redirectUri: cfg.redirectUri,
    scopes: ['openid', 'profile'],
    pkce: true,
  })

  return {
    async signInWithOkta() {
      await okta.signInWithRedirect()
    },
    async signInWithPassword(username, password) {
      const transaction = await okta.idx.authenticate({ username, password })
      if (transaction.status !== IdxStatus.SUCCESS || !transaction.tokens) throw new Error('Sign-in failed')
      okta.tokenManager.setTokens(transaction.tokens)
      const session = toSession(transaction.tokens)
      if (!session) throw new Error('Sign-in failed')
      return session
    },
    async completeRedirect() {
      await okta.handleRedirect()
      return toSession(await okta.tokenManager.getTokens())
    },
    async currentSession() {
      return toSession(await okta.tokenManager.getTokens())
    },
    async signOut() {
      await okta.signOut()
    },
  }
}
