import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { IS_PUBLIC } from './public.decorator';
import { Principal, ROLES, Role } from './principal';

export const TOKEN_VERIFIER = 'TOKEN_VERIFIER';

export interface TokenVerifier {
  verify(token: string): Promise<Record<string, unknown>>;
}

/** Validates Okta-issued JWTs against the issuer's JWKS (ADR-0010). */
export function createOktaTokenVerifier(issuer: string, audience: string): TokenVerifier {
  const jwks = createRemoteJWKSet(new URL(`${issuer}/v1/keys`));
  return {
    verify: async (token) => (await jwtVerify(token, jwks, { issuer, audience })).payload,
  };
}

export function oktaTokenVerifierFromEnv(): TokenVerifier {
  const issuer = process.env.OKTA_ISSUER;
  const audience = process.env.OKTA_AUDIENCE;
  if (!issuer || !audience) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('OKTA_ISSUER and OKTA_AUDIENCE must be set in production');
    }
    return {
      verify: async () => {
        throw new Error('Okta is not configured');
      },
    };
  }
  return createOktaTokenVerifier(issuer, audience);
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers?.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw new UnauthorizedException();

    let claims: Record<string, unknown>;
    try {
      claims = await this.verifier.verify(token);
    } catch {
      throw new UnauthorizedException();
    }
    request.principal = this.toPrincipal(claims);
    return true;
  }

  private toPrincipal(claims: Record<string, unknown>): Principal {
    const role = claims.wfc_role as Role;
    if (typeof claims.sub !== 'string' || !ROLES.includes(role)) throw new ForbiddenException();
    const organizationId = typeof claims.org_id === 'string' && claims.org_id ? claims.org_id : null;
    if ((role === 'org_admin' || role === 'org_staff') && !organizationId) throw new ForbiddenException();
    return { userId: claims.sub, role, organizationId };
  }
}
