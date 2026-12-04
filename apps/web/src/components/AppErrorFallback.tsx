import { Alert, Button, Group, Stack, Text, Title } from '@mantine/core';
import type { FallbackProps } from 'react-error-boundary';
import { Link } from 'react-router-dom';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return 'Неизвестная ошибка отрисовки';
}

/** Fallback для `react-error-boundary` — UI на русском, в стиле сайта. */
export function AppErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <Stack gap="md" py="xl" maw={520} mx="auto">
      <Title order={2}>Что-то пошло не так</Title>
      <Text c="dimmed">Страница не смогла отрисоваться. Можно повторить попытку или вернуться на главную.</Text>
      <Alert color="red" title="Ошибка">
        {errorMessage(error)}
      </Alert>
      <Group gap="sm">
        <Button color="teal" onClick={resetErrorBoundary}>
          Повторить
        </Button>
        <Button component={Link} to="/" variant="light" color="teal" onClick={resetErrorBoundary}>
          На главную
        </Button>
      </Group>
    </Stack>
  );
}
