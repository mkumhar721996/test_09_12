import { SetMetadata } from '@nestjs/common';

export const ALLOWED_ROLES_KEY = 'allowedRoles';

/** Limits a route to the named roles; without it any signed-in user may call the route. */
export const AllowedRoles = (...roles: string[]) => SetMetadata(ALLOWED_ROLES_KEY, roles);
