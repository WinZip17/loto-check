import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Alert, Anchor, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { isRuClusterEmail } from '@loto/shared';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

export function LoginPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    setLocalError(null);

    if (!isRuClusterEmail(email)) {
      setLocalError('Email должен быть в зоне РФ (.ru, .su, .рф)');
      return;
    }

    try {
      await login(email.trim(), password);
      navigate('/');
    } catch {
      // ошибка уже в store
    }
  }

  return (
    <Paper component="form" onSubmit={onSubmit} maw={420} mx="auto" p="xl" radius="lg" withBorder className="loto-surface">
      <Stack>
        <Title order={2}>Вход</Title>
        <Text c="dimmed" size="sm">
          Email из ru-кластера и пароль.
        </Text>

        {(localError || error) && (
          <Alert color="red" title="Ошибка">
            {localError ?? error}
          </Alert>
        )}

        <TextInput
          label="Email"
          placeholder="user@mail.ru"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          required
          autoComplete="email"
        />
        <PasswordInput
          label="Пароль"
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
          required
          autoComplete="current-password"
        />
        <Button type="submit" color="teal" loading={loading}>
          Войти
        </Button>
        <Text size="sm">
          Нет аккаунта?{' '}
          <Anchor component={Link} to="/register">
            Регистрация
          </Anchor>
        </Text>
      </Stack>
    </Paper>
  );
}
