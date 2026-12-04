import { UserRole } from '@loto/shared';

export function isSuperAdminRole(role: string | null | undefined): boolean {
  return role === UserRole.SuperAdmin;
}
