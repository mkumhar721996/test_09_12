import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedRequest, AuthUser } from '../auth/auth-user';

/** The signed-in user as set on `request.user` by the Okta JWT validation (ADR-0010). */
export const TripUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
  if (!user?.sub || !user.tenantId) throw new UnauthorizedException();
  return user;
});
