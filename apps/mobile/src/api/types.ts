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
  oddsDenominator: number | null;
  oddsHintLines?: OddsHintLine[] | null;
};

export type AuthUser = {
  id: string;
  email: string;
  role: string;
  isBlocked?: boolean;
  pushEnabled?: boolean;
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
  defaultMinThreshold: number;
  defaultDesiredThreshold: number;
  notifyYellow: boolean;
  notifyGreen: boolean;
  hiddenOnHome: boolean;
};

export type FeedbackMessage = {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  archivedAt: string | null;
};

export type ApiErrorBody = {
  message?: string | string[];
  statusCode?: number;
};
