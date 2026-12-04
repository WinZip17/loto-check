import { Link, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterScreen() {
  const theme = useTheme();
  const register = useAuthStore((s) => s.register);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const loading = useAuthStore((s) => s.loading);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function onSubmit() {
    clearError();
    try {
      await register(email.trim(), password);
      router.replace('/(tabs)/profile');
    } catch {
      // store
    }
  }

  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.background }]}>
      <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onBackground }]}>
        Регистрация
      </Text>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        Email: домены .ru / .su / .рф. Пароль не короче 8 символов.
      </Text>
      {error ? (
        <Text style={{ color: theme.colors.error }} variant="bodyMedium">
          {error}
        </Text>
      ) : null}
      <TextInput label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput label="Пароль" secureTextEntry value={password} onChangeText={setPassword} />
      <Button mode="contained" loading={loading} onPress={() => void onSubmit()}>
        Зарегистрироваться
      </Button>
      <Link href="/login" asChild>
        <Button mode="text">Уже есть аккаунт? Войти</Button>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 20, gap: 12 },
  title: { fontWeight: '700' },
});
