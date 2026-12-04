import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, StyleSheet, View } from 'react-native';
import { type Href, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { ActivityIndicator, Button, Text, useTheme } from 'react-native-paper';
import { getConnectivityMessage, isAuthExpiredError, isConnectivityError } from '@/api/client';
import { fetchMe } from '@/api/endpoints';
import { SimonGame } from '@/components/SimonGame';
import { setOfflineScreenVisible } from '@/navigation/offline';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';

type OfflineView = 'status' | 'game';

export default function OfflineScreen() {
  const theme = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ message?: string; returnTo?: string }>();
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const loadLotteries = useLotteriesStore((s) => s.load);
  const clearLotteriesError = useLotteriesStore((s) => s.clearError);

  const returnTo = typeof params.returnTo === 'string' && params.returnTo.length > 0 ? params.returnTo : '/';
  const initialMessage =
    typeof params.message === 'string' && params.message.length > 0 ? params.message : 'Нет связи с сервером. Проверьте интернет.';

  const [view, setView] = useState<OfflineView>('status');
  const [message, setMessage] = useState(initialMessage);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const leftRef = useRef(false);

  useEffect(() => {
    setOfflineScreenVisible(true);
    leftRef.current = false;
    return () => setOfflineScreenVisible(false);
  }, []);

  const leaveTo = useCallback(
    (href: Href) => {
      if (leftRef.current) return;
      leftRef.current = true;
      // replace — offline не остаётся в истории (свайп назад не вернёт сюда)
      router.replace(href);
    },
    [router],
  );

  const tryRestore = useCallback(async () => {
    if (busyRef.current || leftRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (token) {
        try {
          const user = await fetchMe(token);
          setUser(user);
        } catch (error) {
          if (isAuthExpiredError(error)) {
            await logout();
            clearLotteriesError();
            leaveTo('/login');
            return;
          }
          if (isConnectivityError(error)) {
            throw error;
          }
        }
      }

      await loadLotteries();
      clearLotteriesError();
      leaveTo(returnTo as Href);
    } catch (error) {
      if (!leftRef.current) {
        setMessage(getConnectivityMessage(error));
        setView('status');
      }
    } finally {
      busyRef.current = false;
      if (!leftRef.current) setBusy(false);
    }
  }, [token, setUser, logout, loadLotteries, clearLotteriesError, leaveTo, returnTo]);

  useEffect(() => {
    let appState: AppStateStatus = AppState.currentState;
    const onChange = (next: AppStateStatus) => {
      const wasBackground = appState === 'background' || appState === 'inactive';
      appState = next;
      if (!wasBackground || next !== 'active') return;
      void tryRestore();
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [tryRestore]);

  // Заголовок стека под режим
  useEffect(() => {
    navigation.setOptions({ title: view === 'game' ? 'Светофор' : 'Нет связи' });
  }, [navigation, view]);

  if (view === 'game') {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
        <SimonGame onBack={() => setView('status')} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineSmall" style={{ color: theme.colors.onBackground, textAlign: 'center' }}>
        Нет связи
      </Text>
      <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
        {message}
      </Text>
      {busy ? <ActivityIndicator style={{ marginTop: 8 }} /> : null}
      <Button mode="contained" onPress={() => void tryRestore()} loading={busy} disabled={busy} style={styles.button}>
        Обновить
      </Button>

      <View style={styles.easter}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
          Пока нет интернета, можно размяться
        </Text>
        <Button mode="outlined" onPress={() => setView('game')} disabled={busy} style={styles.button}>
          Играть
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  button: {
    alignSelf: 'center',
    minWidth: 180,
    marginTop: 8,
  },
  easter: {
    marginTop: 28,
    gap: 4,
    alignItems: 'center',
  },
});
