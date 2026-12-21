/** The validated Okta user the auth layer places on the request (ADR-0010). */
export interface AuthUser {
  sub: string;
  name?: string;
  tenantId: string;
  roles: string[];
}

export interface AuthenticatedRequest {
  user?: AuthUser;
}
