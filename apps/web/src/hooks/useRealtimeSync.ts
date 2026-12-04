import { useEffect, useRef } from 'react';
import { notifications } from '@mantine/notifications';
import { SocketEvents, type LotterySignalPayload } from '@loto/shared';
import { io, type Socket } from 'socket.io-client';
import { getApiBaseUrl } from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import { useBrowserNotifyStore } from '@/stores/browserNotifyStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { showLotteryBrowserNotification } from '@/utils/browserNotifications';
import { formatRub } from '@/utils/format';

/** Не дёргать API пачкой при visibility+focus+connect сразу после сна. */
const REFRESH_DEBOUNCE_MS = 1500;

export function useRealtimeSync(): void {
  const token = useAuthStore((s) => s.token);
  const loadLotteries = useLotteriesStore((s) => s.load);
  const markSignalSeen = useBrowserNotifyStore((s) => s.markSignalSeen);
  const socketRef = useRef<Socket | null>(null);
  const lastRefreshAtRef = useRef(0);

  useEffect(() => {
    const baseUrl = getApiBaseUrl();
    const socket = io(baseUrl.length > 0 ? baseUrl : undefined, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : {},
      // После сна — быстрее понять, что соединение мертво
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });
    socketRef.current = socket;

    const refreshNow = (opts?: { silent?: boolean }) => {
      const now = Date.now();
      if (now - lastRefreshAtRef.current < REFRESH_DEBOUNCE_MS) {
        return;
      }
      lastRefreshAtRef.current = now;
      void loadLotteries(opts);
    };

    /** Пробуждение вкладки / bfcache / сеть: сокет + REST, не ждать games:updated */
    const resumeLiveData = () => {
      if (document.visibilityState === 'hidden') {
        return;
      }
      if (socket && !socket.connected) {
        socket.connect();
      }
      // Кэш только для мгновенной отрисовки — ждём API со скелетоном при наличии кэша
      refreshNow();
    };

    socket.on('connect', () => {
      // Сразу актуальный список после (пере)подключения, не только по games:updated
      refreshNow({ silent: true });
    });

    socket.on(SocketEvents.GamesUpdated, () => {
      void loadLotteries({ silent: true });
    });

    socket.on(SocketEvents.LotterySignal, (payload: LotterySignalPayload) => {
      // Авторизованный клиент слушает только персональные сигналы (user-room).
      if (token && payload.source === 'public') {
        return;
      }
      if (!token && payload.source === 'user') {
        return;
      }
      if (payload.kind !== 'green' && payload.kind !== 'yellow') {
        return;
      }

      const isGreen = payload.kind === 'green';
      const title = isGreen ? 'Зелёный сигнал' : 'Жёлтый сигнал';
      const message = `${payload.name}: суперприз ${formatRub(payload.superPrize)}`;

      notifications.show({
        title,
        message,
        color: isGreen ? 'teal' : 'yellow',
        autoClose: 8000,
      });

      // Браузерные уведомления — только для авторизованных (сервер уже учёл notifyYellow/Green).
      if (token) {
        markSignalSeen();
        showLotteryBrowserNotification(payload);
      }

      void loadLotteries({ silent: true });
    });

    document.addEventListener('visibilitychange', resumeLiveData);
    window.addEventListener('focus', resumeLiveData);
    window.addEventListener('online', resumeLiveData);
    window.addEventListener('pageshow', resumeLiveData);

    return () => {
      document.removeEventListener('visibilitychange', resumeLiveData);
      window.removeEventListener('focus', resumeLiveData);
      window.removeEventListener('online', resumeLiveData);
      window.removeEventListener('pageshow', resumeLiveData);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, loadLotteries, markSignalSeen]);
}
