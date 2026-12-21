import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/auth-user';
import { RATING_ROLES, Role } from './defect.types';

export interface DefectActor {
  role: Role;
  tenantId: string;
  sub: string;
}

const ROLE_BY_LABEL: Record<string, Role> = {
  Reporter: 'reporter',
  Developer: 'developer',
  'QA/Tester': 'qa_tester',
  'Manager/Admin': 'manager_admin',
};

/**
 * The signed-in user as set on `request.user` by the Okta JWT validation (ADR-0010), the same
 * AuthUser shape the attachments module reads. The role is never read from the body or a header.
 * A user with several roles gets the one that may rate severity and priority, if any.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): DefectActor => {
  const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
  const roles = (user?.roles ?? []).flatMap((label) => ROLE_BY_LABEL[label] ?? []);
  const role = roles.find((r) => RATING_ROLES.includes(r)) ?? roles[0];
  if (!user || !role) throw new UnauthorizedException();
  return { role, tenantId: user.tenantId, sub: user.sub };
});
