/**
 * Контракт Stoloto (частичный): поля, которые сохраняем.
 * Время розыгрыша: `draw.date` — unix-секунды (МСК при отображении).
 * Таймер: `draws[].remainingSeconds` из time-to-draw.
 */
export type StolotoDrawInfo = {
  status?: string;
  date?: number;
  superPrize?: number;
  jackpots?: number[];
  jackpotGuaranteed?: number;
  betCost?: number;
};

export type StolotoGameInfo = {
  name: string;
  draw?: StolotoDrawInfo;
};

export type StolotoGamesInfoResponse = {
  /** В актуальном API — `games`; в части примеров встречается `game`. */
  games?: StolotoGameInfo[];
  game?: StolotoGameInfo[];
  requestStatus?: string;
  errors?: unknown[];
};

export type StolotoTimeToDrawItem = {
  game: string;
  drawNumber?: number;
  tvShow?: boolean;
  remainingSeconds?: number;
};

export type StolotoTimeToDrawResponse = {
  draws?: StolotoTimeToDrawItem[];
  requestStatus?: string;
  errors?: unknown[];
};

/** Публичный partner-id веб-клиента Stoloto (заголовок gosloto-partner, QRATOR). */
export const DEFAULT_STOLOTO_GOSLOTO_PARTNER = 'bXMjXFRXZ3coWXh6R3s1NTdUX3dnWlBMLUxmdg';

/** Дефолты конфигурации ingestion, если запись в БД отсутствует. */
export const DEFAULT_INGESTION_CONFIG = {
  key: 'stoloto_games_info',
  url: 'https://www.stoloto.ru/p/api/mobile/api/v35/service/games/info-new',
  timeToDrawUrl: 'https://www.stoloto.ru/p/api/mobile/api/v35/service/games/details/time-to-draw',
  goslotoPartner: DEFAULT_STOLOTO_GOSLOTO_PARTNER,
  /** Обычный интервал между успешными опросами, секунды. */
  intervalSeconds: 60,
  /** Пауза после ошибки/таймаута перед повтором, секунды. */
  retryDelaySeconds: 30,
  enabled: true,
  timeoutMs: 15_000,
} as const;
