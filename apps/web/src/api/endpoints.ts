import { apiRequest } from '@/api/client';
import type {
  AdminFeedbackMessage,
  AdminLottery,
  AdminUser,
  AuthResponse,
  AuthUser,
  FeedbackFilter,
  FeedbackMessage,
  IngestionConfig,
  LotteryStatus,
  UserLotterySetting,
} from '@/api/types';

export type HealthResponse = {
  status: string;
};

export function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health');
}

export function fetchLotteries(token?: string | null): Promise<LotteryStatus[]> {
  return apiRequest<LotteryStatus[]>('/api/lotteries', {
    ...(token ? { token } : {}),
    // Не брать устаревший ответ из HTTP-кэша браузера после сна/F5
    cache: 'no-store',
  });
}

export function register(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function fetchMe(token: string): Promise<AuthUser> {
  return apiRequest<AuthUser>('/api/auth/me', { token });
}

export function changePassword(
  token: string,
  body: { currentPassword: string; newPassword: string; newPasswordConfirm: string },
): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>('/api/users/me/password', {
    method: 'PUT',
    token,
    body: JSON.stringify(body),
  });
}

export function fetchLotterySettings(token: string): Promise<UserLotterySetting[]> {
  return apiRequest<UserLotterySetting[]>('/api/users/me/lottery-settings', { token });
}

export function saveLotterySettings(
  token: string,
  items: Array<{
    lotteryCode: string;
    minThreshold: number;
    desiredThreshold: number;
    notifyYellow: boolean;
    notifyGreen: boolean;
    hiddenOnHome: boolean;
  }>,
): Promise<UserLotterySetting[]> {
  return apiRequest<UserLotterySetting[]>('/api/users/me/lottery-settings', {
    method: 'PUT',
    token,
    body: JSON.stringify({ items }),
  });
}

export function setOddsBudgetRub(token: string, oddsBudgetRub: number): Promise<{ oddsBudgetRub: number }> {
  return apiRequest<{ oddsBudgetRub: number }>('/api/users/me/odds-budget', {
    method: 'PUT',
    token,
    body: JSON.stringify({ oddsBudgetRub }),
  });
}

export function sendFeedback(token: string, body: { subject: string; body: string }): Promise<FeedbackMessage> {
  return apiRequest<FeedbackMessage>('/api/feedback', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
}

export function fetchMyFeedback(token: string): Promise<FeedbackMessage[]> {
  return apiRequest<FeedbackMessage[]>('/api/feedback/me', { token, cache: 'no-store' });
}

export function adminFetchFeedback(
  token: string,
  options: { filter: FeedbackFilter; sort: 'asc' | 'desc' },
): Promise<AdminFeedbackMessage[]> {
  const params = new URLSearchParams({ filter: options.filter, sort: options.sort });
  return apiRequest<AdminFeedbackMessage[]>(`/api/admin/feedback?${params.toString()}`, { token, cache: 'no-store' });
}

export function adminMarkFeedbackRead(token: string, id: string): Promise<AdminFeedbackMessage> {
  return apiRequest<AdminFeedbackMessage>(`/api/admin/feedback/${id}/read`, {
    method: 'PATCH',
    token,
  });
}

export function adminArchiveFeedback(token: string, id: string): Promise<AdminFeedbackMessage> {
  return apiRequest<AdminFeedbackMessage>(`/api/admin/feedback/${id}/archive`, {
    method: 'PATCH',
    token,
  });
}

export function adminDeleteFeedback(token: string, id: string): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>(`/api/admin/feedback/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function adminFetchUsers(token: string): Promise<AdminUser[]> {
  return apiRequest<AdminUser[]>('/api/admin/users', { token });
}

export function adminSetUserBlocked(token: string, userId: string, isBlocked: boolean): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/api/admin/users/${userId}/block`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isBlocked }),
  });
}

export function adminFetchUserSettings(token: string, userId: string): Promise<UserLotterySetting[]> {
  return apiRequest<UserLotterySetting[]>(`/api/admin/users/${userId}/lottery-settings`, { token });
}

export function adminSaveUserSettings(
  token: string,
  userId: string,
  items: Array<{
    lotteryCode: string;
    minThreshold: number;
    desiredThreshold: number;
    notifyYellow: boolean;
    notifyGreen: boolean;
    hiddenOnHome: boolean;
  }>,
): Promise<UserLotterySetting[]> {
  return apiRequest<UserLotterySetting[]>(`/api/admin/users/${userId}/lottery-settings`, {
    method: 'PUT',
    token,
    body: JSON.stringify({ items }),
  });
}

export function adminUpdateUser(token: string, userId: string, body: { email?: string; role?: string }): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
}

export function adminDeleteUser(token: string, userId: string): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>(`/api/admin/users/${userId}`, {
    method: 'DELETE',
    token,
  });
}

export function adminFetchLotteries(token: string): Promise<AdminLottery[]> {
  return apiRequest<AdminLottery[]>('/api/admin/lotteries', { token });
}

export function adminSaveLotteries(
  token: string,
  items: Array<{
    stolotoName: string;
    name?: string | null;
    stolotoGameUrl?: string | null;
    oddsDenominator?: number | null;
    oddsHintLines?: AdminLottery['oddsHintLines'];
    absoluteMinPrize?: number | null;
    minThreshold?: number | null;
    desiredThreshold?: number | null;
    isReady?: boolean;
  }>,
): Promise<AdminLottery[]> {
  return apiRequest<AdminLottery[]>('/api/admin/lotteries', {
    method: 'PUT',
    token,
    body: JSON.stringify({ items }),
  });
}

export function adminFetchIngestionConfig(token: string): Promise<IngestionConfig> {
  return apiRequest<IngestionConfig>('/api/ingestion/config', { token });
}

export function adminSaveIngestionConfig(
  token: string,
  body: Partial<
    Pick<
      IngestionConfig,
      'url' | 'timeToDrawUrl' | 'intervalSeconds' | 'retryDelaySeconds' | 'enabled' | 'timeoutMs' | 'goslotoPartner'
    >
  >,
): Promise<IngestionConfig> {
  return apiRequest<IngestionConfig>('/api/ingestion/config', {
    method: 'PUT',
    token,
    body: JSON.stringify(body),
  });
}

export function adminRunIngestion(token: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>('/api/ingestion/run', {
    method: 'POST',
    token,
  });
}
