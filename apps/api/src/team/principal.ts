/** The signed-in identity, populated on the request by the Okta JWT validation (ADR-0010). */
export interface Principal {
  sub: string;
  tenantId: string;
  roles: string[];
}
