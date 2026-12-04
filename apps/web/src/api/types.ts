import type { OddsHintLine, TrafficLight } from '@loto/shared';

export type LotteryStatus = {
  code: string;
  name: string;
  stolotoName: string;
  stolotoGameUrl?: string | null;
  minThreshold: number;
  desiredThreshold: number;
  isReady: boolean;
  superPrize: number | null;
  trafficLight: TrafficLight | null;
  status: string | null;
  drawAt: string | null;
  betCost: number | null;
  remainingSeconds: number | null;
  jackpotGuaranteed: number | null;
  jackpots: number[] | null;
  fetchedAt: string | null;
  /** Знаменатель шанса на 1 билет (N в «1:N»); отображение считает клиент */
  oddsDenominator: number | null;
  /** Пояснение шансов по категориям; null — без иконки (i) */
  oddsHintLines?: OddsHintLine[] | null;
};

export type AdminLottery = {
  stolotoName: string;
  status: string | null;
  superPrize: number | null;
  betCost: number | null;
  drawAt: string | null;
  remainingSeconds: number | null;
  fetchedAt: string | null;
  name: string | null;
  stolotoGameUrl: string | null;
  oddsDenominator: number | null;
  oddsHintLines: OddsHintLine[] | null;
  absoluteMinPrize: number | null;
  minThreshold: number | null;
  desiredThreshold: number | null;
  isReady: boolean;
};

export type AuthUser = {
  id: string;
  email: string;
  role: string;
  isBlocked?: boolean;
  /** Нативные push (mobile Android); на web не используется */
  pushEnabled?: boolean;
  /** Бюджет (₽) для «шанс на N ₽»; гости используют 1000 */
  oddsBudgetRub?: number;
  createdAt: string;
};

export type AuthResponse = {
  accessToken: string;
  user: AuthUser;
};

export type UserLotterySetting = {
  lotteryCode: string;
  name: string;
  stolotoName: string;
  absoluteMinPrize: number;
  minThreshold: number;
  desiredThreshold: number;
  /** Пороги каталога — для «Сбросить по умолчанию» */
  defaultMinThreshold: number;
  defaultDesiredThreshold: number;
  notifyYellow: boolean;
  notifyGreen: boolean;
  /** Скрыть на главной (фильтр на клиенте) */
  hiddenOnHome: boolean;
};

export type AdminUser = {
  id: string;
  email: string;
  role: string;
  isBlocked: boolean;
  createdAt: string;
};

export type FeedbackMessage = {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  archivedAt: string | null;
};

export type AdminFeedbackMessage = FeedbackMessage & {
  userEmail: string;
};

export type FeedbackFilter = 'active' | 'archived' | 'all';

export type IngestionConfig = {
  key: string;
  url: string;
  timeToDrawUrl: string;
  intervalSeconds: number;
  retryDelaySeconds: number;
  enabled: boolean;
  timeoutMs: number;
  goslotoPartner: string;
  source: 'database' | 'defaults';
};

export type ApiErrorBody = {
  message?: string | string[];
  statusCode?: number;
};
