/**
 * The signed-in user as the Access, Roles & Sign-in story's Okta JWT guard
 * (ADR-0010) will attach it to the request. Until then no request has a user.
 */
export interface RequestUser {
  role: string;
}
