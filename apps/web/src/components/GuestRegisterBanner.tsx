import { useState } from 'react';
import { Alert, Button, Group, List, Text } from '@mantine/core';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'loto-guest-register-banner-dismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

type Props = {
  /** Показывать только гостям (без JWT) */
  visible: boolean;
};

export function GuestRegisterBanner({ visible }: Props) {
  const [dismissed, setDismissed] = useState(readDismissed);

  if (!visible || dismissed) {
    return null;
  }

  function dismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setDismissed(true);
  }

  return (
    <Alert color="teal" title="Больше возможностей с аккаунтом" withCloseButton onClose={dismiss} closeButtonLabel="Закрыть">
      <Text size="sm" mb="xs">
        Гостям доступен общий светофор по порогам каталога. После регистрации вы настраиваете сервис под себя:
      </Text>
      <List size="sm" mb="md" spacing={4}>
        <List.Item>Свои пороги жёлтого и зелёного сигнала по каждой лотерее</List.Item>
        <List.Item>Уведомления о смене цвета (в приложении и в браузере, когда вкладка в фоне)</List.Item>
        <List.Item>Скрытие лотерей, которые вам неинтересны, с главной страницы</List.Item>
      </List>
      <Group gap="sm">
        <Button component={Link} to="/register" size="sm" color="teal">
          Зарегистрироваться
        </Button>
        <Button component={Link} to="/login" size="sm" variant="light" color="teal">
          Войти
        </Button>
        <Button size="sm" variant="default" onClick={dismiss}>
          Закрыть
        </Button>
      </Group>
    </Alert>
  );
}
