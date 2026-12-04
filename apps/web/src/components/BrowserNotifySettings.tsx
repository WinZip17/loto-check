import { useEffect } from 'react';
import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useBrowserNotifyStore } from '@/stores/browserNotifyStore';

export function BrowserNotifySettings() {
  const permission = useBrowserNotifyStore((s) => s.permission);
  const refreshPermission = useBrowserNotifyStore((s) => s.refreshPermission);
  const requestPermission = useBrowserNotifyStore((s) => s.requestPermission);

  useEffect(() => {
    refreshPermission();
    const onVis = () => refreshPermission();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [refreshPermission]);

  if (permission === 'unsupported') {
    return (
      <Alert color="gray" title="Уведомления браузера">
        Этот браузер не поддерживает системные уведомления.
      </Alert>
    );
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={600}>
        Уведомления браузера
      </Text>
      <Text size="sm" c="dimmed">
        Те же сигналы, что и в приложении (с учётом галочек ниже). Работают, пока открыта вкладка сайта — в том числе в фоне.
      </Text>
      {permission === 'granted' ? (
        <Alert color="teal" title="Включены">
          Браузер будет показывать уведомления о сигналах, когда вкладка не на экране.
        </Alert>
      ) : null}
      {permission === 'denied' ? (
        <Alert color="yellow" title="Запрещены">
          Разрешение отклонено. Включите уведомления для этого сайта в настройках браузера.
        </Alert>
      ) : null}
      {permission === 'default' ? (
        <Group>
          <Button
            color="teal"
            variant="light"
            onClick={() => {
              void (async () => {
                const result = await requestPermission();
                if (result === 'granted') {
                  notifications.show({
                    title: 'Готово',
                    message: 'Уведомления браузера включены',
                    color: 'teal',
                  });
                } else if (result === 'denied') {
                  notifications.show({
                    title: 'Отклонено',
                    message: 'Можно включить позже в настройках браузера',
                    color: 'yellow',
                  });
                }
              })();
            }}
          >
            Включить уведомления браузера
          </Button>
        </Group>
      ) : null}
    </Stack>
  );
}
