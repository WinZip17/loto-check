/** Роли пользователей «Лотерейный светофор». */
export const UserRole = {
  User: 'user',
  Admin: 'admin',
  SuperAdmin: 'super_admin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const USER_ROLES: readonly UserRole[] = [UserRole.User, UserRole.Admin, UserRole.SuperAdmin] as const;

const ROLE_RANK: Record<UserRole, number> = {
  [UserRole.User]: 1,
  [UserRole.Admin]: 2,
  [UserRole.SuperAdmin]: 3,
};

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

/** Проверка иерархии: super_admin > admin > user. */
export function hasAtLeastRole(actual: UserRole, required: UserRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}
