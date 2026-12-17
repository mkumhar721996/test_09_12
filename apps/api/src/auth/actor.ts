import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';

export type Role = 'wfc_admin' | 'fundraising_consultant' | 'org_admin' | 'org_staff';

// Minimal shape consumed from the sign-in work (STORY-046), which owns authentication.
export type Actor = { userId: string; role: Role; organizationId?: string };

export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest().actor as Actor | undefined;
  if (!actor) {
    throw new UnauthorizedException();
  }
  return actor;
});
