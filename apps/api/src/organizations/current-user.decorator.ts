import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { CurrentUser as CurrentUserShape } from './organization-scope';

/** Reads `request.user`, set by the Okta JWT guard; answers 401 when it is missing. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserShape => {
    const user = ctx.switchToHttp().getRequest<{ user?: CurrentUserShape }>().user;
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  },
);
