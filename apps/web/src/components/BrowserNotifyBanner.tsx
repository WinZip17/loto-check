import { Alert, Button, Group, Text } from '@mantine/core';
import { useBrowserNotifyStore } from '@/stores/browserNotifyStore';

type Props = {
  visible: boolean;
};

export function BrowserNotifyBanner({ visible }: Props) {
  const permission = useBrowserNotifyStore((s) => s.permission);
  const requestPermission = useBrowserNotifyStore((s) => s.requestPermission);
  const dismissBanner = useBrowserNotifyStore((s) => s.dismissBanner);

  if (!visible || permission !== 'default') {
    return null;
  }

  return (
    <Alert color="teal" title="Уведомления браузера" withCloseButton onClose={dismissBanner}>
      <Text size="sm" mb="sm">
        Разрешите уведомления, чтобы не пропустить жёлтый или зелёный сигнал, даже когда вкладка в фоне (сайт должен оставаться открытым).
      </Text>
      <Group gap="sm">
        <Button
          size="xs"
          color="teal"
          onClick={() => {
            void requestPermission();
          }}
        >
          Разрешить
        </Button>
        <Button size="xs" variant="default" onClick={dismissBanner}>
          Не сейчас
        </Button>
      </Group>
    </Alert>
  );
}
