import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Anchor, Center, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { isAdminRole, isSuperAdminRole } from '@/utils/roles';

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();

  if (loading) {
    return (
      <Center py="xl">
        <Loader color="teal" />
      </Center>
    );
  }

  if (token && !user) {
    return (
      <Center py="xl">
        <Stack gap="sm" maw={420}>
          <Title order={4}>Нет связи с сервером</Title>
          <Text size="sm" c="dimmed">
            Админка станет доступна после восстановления сети — обновите страницу.
          </Text>
        </Stack>
      </Center>
    );
  }

  if (!user || !isAdminRole(user.role)) {
    return <Navigate to="/" replace />;
  }

  const linkStyle = (active: boolean) => ({
    fontWeight: active ? 700 : 500,
    color: active ? 'var(--loto-brand)' : 'var(--loto-muted)',
    textDecoration: active ? 'underline' : 'none',
  });

  return (
    <Stack gap="lg">
      <Title order={2}>Админка</Title>
      <Group gap="md">
        <Anchor component={Link} to="/admin/users" style={linkStyle(location.pathname.includes('/admin/users'))}>
          Пользователи
        </Anchor>
        <Anchor component={Link} to="/admin/lotteries" style={linkStyle(location.pathname.includes('/admin/lotteries'))}>
          Лотереи
        </Anchor>
        <Anchor component={Link} to="/admin/feedback" style={linkStyle(location.pathname.includes('/admin/feedback'))}>
          Обратная связь
        </Anchor>
        {isSuperAdminRole(user.role) ? (
          <Anchor component={Link} to="/admin/ingestion" style={linkStyle(location.pathname.includes('/admin/ingestion'))}>
            Ingestion
          </Anchor>
        ) : null}
      </Group>
      <Outlet />
    </Stack>
  );
}
