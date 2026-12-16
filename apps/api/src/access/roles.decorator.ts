import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Limits a route to the given roles; `RolesGuard` enforces it. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
