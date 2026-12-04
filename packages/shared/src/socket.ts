/**
 * Имена Socket.io-событий (клиенты web/mobile должны использовать те же константы).
 * Тела событий: games:updated — без payload; lottery:signal — см. тип ниже.
 */
export const SocketRooms = {
  Public: 'public',
  user: (userId: string) => `user:${userId}`,
} as const;

export const SocketEvents = {
  /** После успешного info-new + записи: клиент делает GET /api/games. Без тела. */
  GamesUpdated: 'games:updated',
  /**
   * Сигнал по состоянию светофора.
   * MVP: эмитим только kind=green при переходе в зелёный.
   * Расширяемость: yellow/red и фильтры per-user — после MVP.
   */
  LotterySignal: 'lottery:signal',
} as const;

export type LotterySignalKind = 'green' | 'yellow' | 'red';

export type LotterySignalPayload = {
  kind: LotterySignalKind;
  code: string;
  name: string;
  stolotoName: string;
  superPrize: number;
  minThreshold: number;
  desiredThreshold: number;
  trafficLight: 'red' | 'yellow' | 'green';
  /** public — гости; user — персональная комната. Авторизованный клиент игнорирует public. */
  source: 'public' | 'user';
};
