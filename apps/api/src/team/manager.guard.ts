import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Principal } from './principal';

@Injectable()
export class ManagerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const principal: Principal | undefined = context.switchToHttp().getRequest().principal;
    if (!principal) throw new UnauthorizedException();
    if (!principal.roles.includes('manager')) throw new ForbiddenException();
    return true;
  }
}
