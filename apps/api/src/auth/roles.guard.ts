import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ALLOWED_ROLES_KEY } from './allowed-roles.decorator';
import { AuthenticatedRequest } from './auth-user';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) throw new UnauthorizedException();

    const allowed = this.reflector.getAllAndOverride<string[] | undefined>(ALLOWED_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowed && !user.roles.some((role) => allowed.includes(role))) {
      throw new ForbiddenException('Your role cannot change attachments.');
    }
    return true;
  }
}
