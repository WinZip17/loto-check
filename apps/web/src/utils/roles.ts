import { UserRole } from '@loto/shared';

export function isAdminRole(role: string | null | undefined): boolean {
  return role === UserRole.Admin || role === UserRole.SuperAdmin;
}

export function isSuperAdminRole(role: string | null | undefined): boolean {
  return role === UserRole.SuperAdmin;
}
