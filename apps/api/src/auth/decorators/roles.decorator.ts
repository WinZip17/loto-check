import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@loto/shared';

export const ROLES_KEY = 'roles';

/** Минимальная роль для доступа (с учётом иерархии). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
