import { Injectable, NestMiddleware } from '@nestjs/common';
import { createPublicKey, verify, JsonWebKey } from 'crypto';
import { Principal } from './principal';

interface Jwks {
  keys: (JsonWebKey & { kid?: string })[];
}

const b64json = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/**
 * Validates the Okta-issued RS256 access token (ADR-0010) and sets `request.principal`.
 * Needs OKTA_ISSUER and OKTA_AUDIENCE; the tenant comes from the `tenant_id` claim and the roles from `roles`.
 * A missing or invalid token leaves the principal unset, so ManagerGuard answers 401.
 */
@Injectable()
export class OktaJwtMiddleware implements NestMiddleware {
  private jwks?: Promise<Jwks>;

  async use(req: { headers: Record<string, string | undefined>; principal?: Principal }, _res: unknown, next: () => void) {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (token) req.principal = await this.principalFor(token).catch(() => undefined);
    next();
  }

  private async principalFor(token: string): Promise<Principal | undefined> {
    const issuer = process.env.OKTA_ISSUER;
    const audience = process.env.OKTA_AUDIENCE;
    const [header, payload, signature] = token.split('.');
    if (!issuer || !audience || !signature) return undefined;
    const { alg, kid } = b64json(header);
    if (alg !== 'RS256') return undefined;
    const jwk = (await this.keys(issuer)).keys.find((key) => key.kid === kid);
    if (!jwk) return undefined;
    const valid = verify(
      'RSA-SHA256',
      Buffer.from(`${header}.${payload}`),
      createPublicKey({ key: jwk, format: 'jwk' }),
      Buffer.from(signature, 'base64url'),
    );
    if (!valid) return undefined;
    const claims = b64json(payload);
    const audiences: string[] = [claims.aud].flat();
    if (claims.iss !== issuer || !audiences.includes(audience)) return undefined;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return undefined;
    if (typeof claims.sub !== 'string' || typeof claims.tenant_id !== 'string') return undefined;
    return { sub: claims.sub, tenantId: claims.tenant_id, roles: Array.isArray(claims.roles) ? claims.roles : [] };
  }

  private keys(issuer: string): Promise<Jwks> {
    this.jwks ??= fetch(`${issuer}/v1/keys`)
      .then((response) => {
        if (!response.ok) throw new Error(`Okta keys request failed (${response.status})`);
        return response.json() as Promise<Jwks>;
      })
      .catch((error) => {
        this.jwks = undefined;
        throw error;
      });
    return this.jwks;
  }
}
