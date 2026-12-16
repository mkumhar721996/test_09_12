import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard, TokenVerifier } from './auth.guard';
import { IS_PUBLIC } from './public.decorator';

function ctx(headers: Record<string, string>, isPublic = false) {
  const request: { headers: Record<string, string>; principal?: unknown } = { headers };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => 'h',
    getClass: () => 'c',
  } as unknown as ExecutionContext;
  const reflector = {
    getAllAndOverride: (key: string) => key === IS_PUBLIC && isPublic,
  } as unknown as Reflector;
  return { request, context, reflector };
}

const verifierFor = (claims: Record<string, unknown>): TokenVerifier => ({
  verify: async () => claims,
});

describe('AuthGuard', () => {
  it.each(['wfc_admin', 'fundraising_consultant', 'org_admin', 'org_staff'] as const)(
    'valid token for %s yields a principal',
    async (role) => {
      const { request, context, reflector } = ctx({ authorization: 'Bearer t' });
      const guard = new AuthGuard(reflector, verifierFor({ sub: 'u1', wfc_role: role, org_id: 'A' }));
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect((request.principal as { role: string }).role).toBe(role);
    },
  );

  it('rejects a missing token with 401', async () => {
    const { context, reflector } = ctx({});
    const guard = new AuthGuard(reflector, verifierFor({}));
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an invalid token with 401', async () => {
    const { context, reflector } = ctx({ authorization: 'Bearer bad' });
    const guard = new AuthGuard(reflector, {
      verify: async () => {
        throw new Error('bad signature');
      },
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects Org Admin without org_id with 403', async () => {
    const { context, reflector } = ctx({ authorization: 'Bearer t' });
    const guard = new AuthGuard(reflector, verifierFor({ sub: 'u1', wfc_role: 'org_admin' }));
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an unknown role with 403', async () => {
    const { context, reflector } = ctx({ authorization: 'Bearer t' });
    const guard = new AuthGuard(reflector, verifierFor({ sub: 'u1', wfc_role: 'root' }));
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets a public route through without a token', async () => {
    const { context, reflector } = ctx({}, true);
    const guard = new AuthGuard(reflector, verifierFor({}));
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
