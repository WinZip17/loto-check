import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';

const KEY = 'loto-guest-register-banner-dismissed';

export function GuestRegisterBanner() {
  const theme = useTheme();
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((v) => setDismissed(v === '1'));
  }, []);

  if (dismissed !== false) {
    return null;
  }

  async function dismiss() {
    setDismissed(true);
    try {
      await AsyncStorage.setItem(KEY, '1');
    } catch {
      // ignore
    }
  }

  return (
    <View
      style={[
        styles.wrap,
        {
          borderColor: theme.colors.primary,
          backgroundColor: theme.dark ? 'rgba(61, 186, 143, 0.14)' : 'rgba(15,107,82,0.1)',
        },
      ]}
    >
      <View style={styles.head}>
        <Text variant="titleSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
          Больше возможностей с аккаунтом
        </Text>
        <IconButton icon="close" size={18} onPress={() => void dismiss()} accessibilityLabel="Закрыть" />
      </View>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        Свои пороги жёлтого/зелёного, уведомления о сигналах и скрытие ненужных лотерей.
      </Text>
      <View style={styles.actions}>
        <Link href="/register" asChild>
          <Button mode="contained" compact>
            Зарегистрироваться
          </Button>
        </Link>
        <Button mode="text" compact onPress={() => void dismiss()}>
          Закрыть
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
