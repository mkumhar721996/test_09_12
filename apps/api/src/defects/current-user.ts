import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Role } from './defect.types';

export interface CurrentUserInfo {
  role: Role;
}

// Reads the user that the Okta JWT validation (ADR-0010) puts on the request; never the body or a header.
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): CurrentUserInfo => {
  const user = context.switchToHttp().getRequest<{ user?: CurrentUserInfo }>().user;
  if (!user) throw new UnauthorizedException();
  return user;
});
