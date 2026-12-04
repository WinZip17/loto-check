import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppToast } from '@/components/AppToast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { syncNativePushTokenIfEnabled } from '@/push/nativePush';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { useThemeStore } from '@/stores/themeStore';
import { darkTheme, lightTheme } from '@/theme/paper';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // ignore — web / already hidden
});

function Bootstrap() {
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const hydrateLotteriesCache = useLotteriesStore((s) => s.hydrateCache);
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const themeReady = useThemeStore((s) => s.hydrated);
  const scheme = useThemeStore((s) => s.scheme);
  const paperTheme = scheme === 'dark' ? darkTheme : lightTheme;
  const bg = paperTheme.colors.background;

  useEffect(() => {
    void hydrateAuth();
    void hydrateTheme();
    void hydrateLotteriesCache();
  }, [hydrateAuth, hydrateTheme, hydrateLotteriesCache]);

  useEffect(() => {
    if (!hydrated || !themeReady) return;
    void SplashScreen.hideAsync().catch(() => {
      // ignore
    });
  }, [hydrated, themeReady]);

  useEffect(() => {
    if (!hydrated || !token || !user?.pushEnabled) return;
    void syncNativePushTokenIfEnabled(token, user.pushEnabled);
  }, [hydrated, token, user?.pushEnabled]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', scheme);
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
    const root = document.getElementById('root');
    if (root) root.style.backgroundColor = bg;
  }, [scheme, bg]);

  useRealtimeSync();

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: bg },
          headerStyle: { backgroundColor: paperTheme.colors.surface },
          headerTintColor: paperTheme.colors.onSurface,
          headerTitleStyle: { color: paperTheme.colors.onSurface },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: 'modal', headerShown: true, title: 'Вход' }} />
        <Stack.Screen name="register" options={{ presentation: 'modal', headerShown: true, title: 'Регистрация' }} />
        <Stack.Screen name="offline" options={{ headerShown: true, title: 'Нет связи', presentation: 'card' }} />
      </Stack>
      <AppToast />
    </View>
  );
}

export default function RootLayout() {
  const scheme = useThemeStore((s) => s.scheme);
  const theme = scheme === 'dark' ? darkTheme : lightTheme;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <Bootstrap />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
