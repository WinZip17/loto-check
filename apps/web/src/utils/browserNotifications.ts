import type { LotterySignalPayload } from '@loto/shared';
import { formatRub } from '@/utils/format';

export type BrowserNotifyPermission = NotificationPermission | 'unsupported';

export function getBrowserNotifyPermission(): BrowserNotifyPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function isBrowserNotifySupported(): boolean {
  return getBrowserNotifyPermission() !== 'unsupported';
}

/** Запрос разрешения — только из обработчика клика пользователя. */
export async function requestBrowserNotifyPermission(): Promise<BrowserNotifyPermission> {
  if (!isBrowserNotifySupported()) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();;
  } catch {
    return getBrowserNotifyPermission();
  }
}

/**
 * Системное уведомление браузера (вкладка может быть в фоне).
 * При активной вкладке не дублируем тост — только если document.hidden.
 */
export function showLotteryBrowserNotification(payload: LotterySignalPayload): void {
  if (getBrowserNotifyPermission() !== 'granted') {
    return;
  }
  if (typeof document !== 'undefined' && !document.hidden) {
    return;
  }

  const isGreen = payload.kind === 'green';
  const title = isGreen ? 'Зелёный сигнал' : 'Жёлтый сигнал';
  const body = `${payload.name}: суперприз ${formatRub(payload.superPrize)}`;

  try {
    const n = new Notification(title, {
      body,
      icon: '/favicon.svg',
      tag: `loto-signal-${payload.stolotoName}-${payload.kind}`,
      lang: 'ru',
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // ignore (старые браузеры / запрет)
  }
}
