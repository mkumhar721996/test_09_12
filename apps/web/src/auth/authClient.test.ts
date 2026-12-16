import { describe, it, expect, vi, beforeEach } from 'vitest'

const okta = vi.hoisted(() => ({
  signInWithRedirect: vi.fn(),
  handleRedirect: vi.fn(),
  authenticate: vi.fn(),
  setTokens: vi.fn(),
  getTokens: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@okta/okta-auth-js', () => ({
  IdxStatus: { SUCCESS: 'SUCCESS' },
  OktaAuth: class {
    signInWithRedirect = okta.signInWithRedirect
    handleRedirect = okta.handleRedirect
    signOut = okta.signOut
    idx = { authenticate: okta.authenticate }
    tokenManager = { setTokens: okta.setTokens, getTokens: okta.getTokens }
  },
}))

import { createOktaAuthClient } from './authClient'

const tokens = {
  accessToken: { accessToken: 'at', claims: { wfc_role: 'org_admin', org_id: 'A' } },
  idToken: { claims: { name: 'Maya Okafor' } },
}
const cfg = { issuer: 'https://idp.test', clientId: 'cid', redirectUri: 'http://app.test/login/callback' }

describe('okta auth client', () => {
  beforeEach(() => vi.clearAllMocks())

  it('signInWithOkta redirects to Okta', async () => {
    await createOktaAuthClient(cfg).signInWithOkta()
    expect(okta.signInWithRedirect).toHaveBeenCalledOnce()
  })

  it('completeRedirect maps tokens to a session with role and organization', async () => {
    okta.handleRedirect.mockResolvedValue(undefined)
    okta.getTokens.mockResolvedValue(tokens)
    const session = await createOktaAuthClient(cfg).completeRedirect()
    expect(session).toEqual({ accessToken: 'at', name: 'Maya Okafor', role: 'org_admin', organizationId: 'A' })
  })

  it('completeRedirect rejects when the callback carries an error', async () => {
    okta.handleRedirect.mockRejectedValue(new Error('access_denied'))
    await expect(createOktaAuthClient(cfg).completeRedirect()).rejects.toThrow('access_denied')
  })

  it('signInWithPassword sends credentials to Okta and returns the session', async () => {
    okta.authenticate.mockResolvedValue({ status: 'SUCCESS', tokens })
    const session = await createOktaAuthClient(cfg).signInWithPassword('maya', 'pw')
    expect(okta.authenticate).toHaveBeenCalledWith({ username: 'maya', password: 'pw' })
    expect(okta.setTokens).toHaveBeenCalledWith(tokens)
    expect(session.role).toBe('org_admin')
  })

  it('signInWithPassword rejects when Okta does not complete the sign-in', async () => {
    okta.authenticate.mockResolvedValue({ status: 'FAILURE' })
    await expect(createOktaAuthClient(cfg).signInWithPassword('maya', 'bad')).rejects.toThrow()
  })

  it('rejects a token with an unknown role', async () => {
    okta.getTokens.mockResolvedValue({ ...tokens, accessToken: { accessToken: 'at', claims: { wfc_role: 'root' } } })
    await expect(createOktaAuthClient(cfg).currentSession()).rejects.toThrow()
  })

  it('currentSession is null without stored tokens', async () => {
    okta.getTokens.mockResolvedValue({})
    expect(await createOktaAuthClient(cfg).currentSession()).toBeNull()
  })
})
