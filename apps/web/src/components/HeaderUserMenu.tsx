import { ActionIcon, Menu, Text } from '@mantine/core';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { isAdminRole } from '@/utils/roles';

export function HeaderUserMenu() {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const signedIn = Boolean(token);

  return (
    <Menu shadow="md" width={260} position="bottom-end" offset={8}>
      <Menu.Target>
        <ActionIcon variant="light" color="teal" size="lg" radius="md" aria-label="Меню аккаунта">
          <MenuIcon />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown>
        {signedIn ? (
          <>
            <Menu.Label>Аккаунт</Menu.Label>
            <Text size="sm" px="sm" pb="xs" c="dimmed" style={{ wordBreak: 'break-all' }}>
              {user?.email ?? 'Сессия сохранена (нет связи)'}
            </Text>
            <Menu.Divider />
            <Menu.Item component={Link} to="/profile" disabled={location.pathname === '/profile'}>
              Профиль
            </Menu.Item>
            {isAdminRole(user?.role) ? (
              <Menu.Item component={Link} to="/admin" disabled={location.pathname.startsWith('/admin')}>
                Админка
              </Menu.Item>
            ) : null}
            <Menu.Item color="red" onClick={logout}>
              Выйти
            </Menu.Item>
          </>
        ) : (
          <>
            <Menu.Label>Аккаунт</Menu.Label>
            <Menu.Item component={Link} to="/login" disabled={location.pathname === '/login'}>
              Войти
            </Menu.Item>
            <Menu.Item component={Link} to="/register" disabled={location.pathname === '/register'}>
              Регистрация
            </Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M3 4.5h12M3 9h12M3 13.5h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
