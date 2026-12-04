import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Alert, Anchor, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { isRuClusterEmail } from '@loto/shared';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

export function RegisterPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const register = useAuthStore((s) => s.register);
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
    if (password.length < 8) {
      setLocalError('Пароль должен содержать минимум 8 символов');
      return;
    }

    try {
      await register(email.trim(), password);
      navigate('/');
    } catch {
      // ошибка уже в store
    }
  }

  return (
    <Paper component="form" onSubmit={onSubmit} maw={420} mx="auto" p="xl" radius="lg" withBorder className="loto-surface">
      <Stack>
        <Title order={2}>Регистрация</Title>
        <Text c="dimmed" size="sm">
          Только email зон .ru / .su / .рф. Пароль от 8 символов.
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
        <PasswordInput label="Пароль" value={password} onChange={(e) => setPassword(e.currentTarget.value)} required autoComplete="new-password" />
        <Button type="submit" color="teal" loading={loading}>
          Создать аккаунт
        </Button>
        <Text size="sm">
          Уже есть аккаунт?{' '}
          <Anchor component={Link} to="/login">
            Войти
          </Anchor>
        </Text>
      </Stack>
    </Paper>
  );
}
