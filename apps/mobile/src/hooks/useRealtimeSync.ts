import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { SocketEvents, type LotterySignalPayload } from '@loto/shared';
import { io, type Socket } from 'socket.io-client';
import { getApiBaseUrl } from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { useToastStore } from '@/stores/toastStore';
import { formatRub } from '@/utils/format';

export function useRealtimeSync(): void {
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const loadLotteries = useLotteriesStore((s) => s.load);
  const showToast = useToastStore((s) => s.show);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const baseUrl = getApiBaseUrl();
    const socket = io(baseUrl, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : {},
    });
    socketRef.current = socket;

    socket.on(SocketEvents.GamesUpdated, () => {
      void loadLotteries({ silent: true }).catch(() => {
        // тихий refetch: баннер на списке, без offline-экрана
      });
    });

    socket.on(SocketEvents.LotterySignal, (payload: LotterySignalPayload) => {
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
      showToast({
        title: isGreen ? 'Зелёный сигнал' : 'Жёлтый сигнал',
        message: `${payload.name}: суперприз ${formatRub(payload.superPrize)}`,
        kind: isGreen ? 'green' : 'yellow',
      });

      void loadLotteries({ silent: true }).catch(() => {
        // ignore
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, hydrated, loadLotteries, showToast]);

  // Свёрнутое приложение не получает games:updated — при возврате тянем REST
  useEffect(() => {
    if (!hydrated) return;

    let appState: AppStateStatus = AppState.currentState;

    const onChange = (next: AppStateStatus) => {
      const wasBackground = appState === 'background' || appState === 'inactive';
      appState = next;
      if (!wasBackground || next !== 'active') return;

      void loadLotteries().catch(() => {
        // баннер на списке при обрыве; loading+скелетон пока идёт refetch
      });
      const socket = socketRef.current;
      if (socket && !socket.connected) {
        socket.connect();
      }
    };

    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [hydrated, loadLotteries]);
}
