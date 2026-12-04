import { Link, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
  const theme = useTheme();
  const login = useAuthStore((s) => s.login);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const loading = useAuthStore((s) => s.loading);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function onSubmit() {
    clearError();
    try {
      await login(email.trim(), password);
      router.back();
    } catch {
      // error in store
    }
  }

  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.background }]}>
      <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onBackground }]}>
        Вход
      </Text>
      {error ? (
        <Text style={{ color: theme.colors.error }} variant="bodyMedium">
          {error}
        </Text>
      ) : null}
      <TextInput label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput label="Пароль" secureTextEntry value={password} onChangeText={setPassword} />
      <Button mode="contained" loading={loading} onPress={() => void onSubmit()}>
        Войти
      </Button>
      <Link href="/register" asChild>
        <Button mode="text">Нет аккаунта? Регистрация</Button>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 20, gap: 12 },
  title: { fontWeight: '700', marginBottom: 8 },
});
