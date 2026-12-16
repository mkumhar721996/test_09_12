import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from 'jose';

export interface AuthenticatedUser {
  subject: string;
  tenantId: string;
}

export const JWKS_RESOLVER = Symbol('JWKS_RESOLVER');

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);
  private remote?: JWTVerifyGetKey;

  constructor(@Optional() @Inject(JWKS_RESOLVER) private readonly resolver?: JWTVerifyGetKey) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const issuer = process.env.OKTA_ISSUER;
    const audience = process.env.OKTA_AUDIENCE;
    if (!issuer || !audience) throw new UnauthorizedException();

    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException();

    try {
      const { payload } = await jwtVerify(token, this.keys(issuer), { issuer, audience });
      const tenantId = payload[process.env.TENANT_CLAIM || 'tenant_id'];
      if (!payload.sub || typeof tenantId !== 'string' || !tenantId) {
        throw new UnauthorizedException();
      }
      req.user = { subject: payload.sub, tenantId } satisfies AuthenticatedUser;
      return true;
    } catch (err) {
      if (!(err instanceof UnauthorizedException)) {
        this.logger.warn(`JWT verification failed: ${err instanceof Error ? err.message : 'unknown'}`);
      }
      throw new UnauthorizedException();
    }
  }

  private keys(issuer: string): JWTVerifyGetKey {
    if (this.resolver) return this.resolver;
    this.remote ??= createRemoteJWKSet(new URL(`${issuer.replace(/\/$/, '')}/v1/keys`));
    return this.remote;
  }
}
