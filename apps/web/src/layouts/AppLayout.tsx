import { Anchor, AppShell, Box, Container, Group, Text, Title } from '@mantine/core';
import { ErrorBoundary } from 'react-error-boundary';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ApiHealthBadge } from '@/components/ApiHealthBadge';
import { AppErrorFallback } from '@/components/AppErrorFallback';
import { ColorSchemeToggle } from '@/components/ColorSchemeToggle';
import { HeaderUserMenu } from '@/components/HeaderUserMenu';

const APK_HREF = '/apk/svetloto.apk';
const FOOTER_YEAR = new Date().getFullYear();

export function AppLayout() {
  const location = useLocation();

  return (
    <AppShell header={{ height: 72 }} padding="md">
      <AppShell.Header
        style={{
          background: 'var(--loto-header-bg)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--loto-border)',
        }}
      >
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Anchor component={Link} to="/" underline="never">
              <Box>
                <Title
                  order={1}
                  style={{
                    fontSize: 'clamp(1.1rem, 2.5vw, 1.45rem)',
                    letterSpacing: '-0.03em',
                    color: 'var(--loto-brand)',
                    margin: 0,
                  }}
                >
                  Лотерейный светофор
                </Title>
                <Text size="xs" c="dimmed" visibleFrom="sm">
                  Статистика и сигналы по лотереям РФ
                </Text>
              </Box>
            </Anchor>

            <Group gap="sm" wrap="nowrap">
              <ApiHealthBadge />
              <ColorSchemeToggle />
              <HeaderUserMenu />
            </Group>
          </Group>
        </Container>
      </AppShell.Header>

      <AppShell.Main>
        <Container size="lg" py="md">
          <ErrorBoundary FallbackComponent={AppErrorFallback} resetKeys={[location.pathname]}>
            <Outlet />
          </ErrorBoundary>
        </Container>

        <Box
          component="footer"
          mt="xl"
          py="md"
          style={{
            borderTop: '1px solid var(--loto-border)',
            background: 'var(--loto-header-bg)',
          }}
        >
          <Container size="lg">
            <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
              <Box maw={520}>
                <Text size="sm" c="dimmed">
                  © {FOOTER_YEAR} Лотерейный светофор. Статистика и сигналы по лотереям РФ. Не является официальным сервисом Столото.
                </Text>
              </Box>
              <Text size="sm" c="dimmed">
                Android:{' '}
                <Anchor href={APK_HREF} download="svetloto.apk" c="var(--loto-brand)" underline="hover">
                  скачать приложение (APK)
                </Anchor>
              </Text>
            </Group>
          </Container>
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}
