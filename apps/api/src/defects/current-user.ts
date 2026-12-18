import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { RATING_ROLES, Role } from './defect.types';

const ROLES: Role[] = ['reporter', 'developer', ...RATING_ROLES];

/**
 * The signed-in user as set on `request.user` by the Okta JWT validation (ADR-0010).
 * The role is never read from the body or a header.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): { role: Role; sub?: string } => {
  const user = ctx.switchToHttp().getRequest<{ user?: { role?: Role; sub?: string } }>().user;
  if (!user?.role || !ROLES.includes(user.role)) throw new UnauthorizedException();
  return { role: user.role, sub: user.sub };
});
