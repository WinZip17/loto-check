import { Button, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Stack align="center" gap="md" py="xl" ta="center">
      <Text
        fw={800}
        style={{
          fontSize: 'clamp(3.5rem, 12vw, 6rem)',
          lineHeight: 1,
          letterSpacing: '-0.04em',
          color: 'var(--loto-brand)',
          opacity: 0.85,
        }}
      >
        404
      </Text>
      <Title order={2}>Страница не найдена</Title>
      <Text c="dimmed" maw={420}>
        Такой страницы нет. Возможно, ссылка устарела или адрес набран с ошибкой.
      </Text>
      <Button component={Link} to="/" color="teal" mt="sm">
        На главную
      </Button>
    </Stack>
  );
}
