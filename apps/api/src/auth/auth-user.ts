/** The validated Okta user the auth layer places on the request (ADR-0010). */
export interface AuthUser {
  sub: string;
  tenantId: string;
  roles: string[];
  /** Display name from the identity token, when it carries one. */
  name?: string;
}

export interface AuthenticatedRequest {
  user?: AuthUser;
}
