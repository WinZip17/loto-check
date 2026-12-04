import { type Href, router } from 'expo-router';
import { getConnectivityMessage, isConnectivityError } from '@/api/client';

let lastOpenAt = 0;
/** Экран /offline сейчас в фокусе — не пушим второй раз в стек. */
let offlineVisible = false;

export function setOfflineScreenVisible(visible: boolean): void {
  offlineVisible = visible;
}

/**
 * Показать экран «нет связи» и запомнить, куда вернуться после восстановления.
 * Не открываем повторно, если offline уже на экране (иначе стек offline→…→offline).
 */
export function openOfflineScreen(message: string, returnTo: string): void {
  const now = Date.now();
  if (now - lastOpenAt < 1000) {
    return;
  }
  lastOpenAt = now;

  const safeReturn = returnTo && returnTo !== '/offline' ? returnTo : '/';
  const payload = {
    pathname: '/offline' as Href,
    params: { message, returnTo: safeReturn },
  } as Parameters<typeof router.push>[0];

  if (offlineVisible) {
    // Уже на offline — только обновим params, без нового push
    router.setParams({ message, returnTo: safeReturn });
    return;
  }

  router.push(payload);
}

/** Если ошибка сетевая — открыть offline-экран; иначе false. */
export function openOfflineIfConnectivityError(error: unknown, returnTo: string): boolean {
  if (!isConnectivityError(error)) {
    return false;
  }
  openOfflineScreen(getConnectivityMessage(error), returnTo);
  return true;
}
