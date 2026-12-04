import * as Notifications from 'expo-notifications';
import Constants, { AppOwnership } from 'expo-constants';
import { Platform } from 'react-native';
import { deleteDeviceToken, registerDeviceToken, setPushEnabled } from '@/api/endpoints';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function isAndroidPushSupported(): boolean {
  return Platform.OS === 'android';
}

export function isExpoGo(): boolean {
  return Constants.appOwnership === AppOwnership.Expo;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('lottery_signals', {
    name: 'Сигналы светофора',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

async function getAndroidFcmToken(): Promise<string> {
  const device = await Notifications.getDevicePushTokenAsync();
  if (device.type !== 'android' || typeof device.data !== 'string' || !device.data) {
    throw new Error('Не удалось получить FCM token. Проверьте google-services.json и сборку native APK.');
  }
  return device.data;
}

/** Запрос разрешения + регистрация FCM token на сервере. */
export async function enableNativePush(accessToken: string): Promise<void> {
  if (!isAndroidPushSupported()) {
    throw new Error('Push только для Android');
  }
  if (isExpoGo()) {
    throw new Error('Push не работают в Expo Go. Соберите native APK с google-services.json.');
  }

  await ensureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== 'granted') {
    throw new Error('Нет разрешения на уведомления. Включите их в настройках системы.');
  }

  const fcmToken = await getAndroidFcmToken();

  await setPushEnabled(accessToken, true);
  try {
    await registerDeviceToken(accessToken, fcmToken, 'android');
  } catch (error) {
    await setPushEnabled(accessToken, false).catch(() => undefined);
    throw error;
  }
}

export async function disableNativePush(accessToken: string): Promise<void> {
  try {
    const fcmToken = await getAndroidFcmToken();
    await deleteDeviceToken(accessToken, fcmToken);
  } catch {
    // ignore token fetch errors on disable
  }
  await setPushEnabled(accessToken, false);
}

/**
 * После логина / рестарта: если push уже включены — обновить FCM token на сервере.
 * Без запроса разрешения (оно уже должно быть granted).
 */
export async function syncNativePushTokenIfEnabled(accessToken: string, pushEnabled: boolean | undefined): Promise<void> {
  if (!pushEnabled || !isAndroidPushSupported() || isExpoGo()) return;
  try {
    await ensureAndroidChannel();
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const fcmToken = await getAndroidFcmToken();
    await registerDeviceToken(accessToken, fcmToken, 'android');
  } catch {
    // тихий sync — UI профиля покажет ошибку при явном включении
  }
}

/**
 * Перед «Тест Push»: гарантировать pushEnabled + актуальный FCM token на сервере.
 */
export async function ensureNativePushReadyForTest(accessToken: string): Promise<void> {
  if (!isAndroidPushSupported()) {
    throw new Error('Push пока только для Android');
  }
  if (isExpoGo()) {
    throw new Error('Тест Push только в native APK.');
  }
  await enableNativePush(accessToken);
}
