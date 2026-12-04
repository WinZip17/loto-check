import { apiRequest } from '@/api/client';
import type { AuthResponse, AuthUser, FeedbackMessage, LotteryStatus, UserLotterySetting } from '@/api/types';

export function fetchLotteries(token?: string | null): Promise<LotteryStatus[]> {
  return apiRequest<LotteryStatus[]>('/api/lotteries', {
    ...(token ? { token } : {}),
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
  return apiRequest<FeedbackMessage[]>('/api/feedback/me', { token });
}

export function fetchPushSettings(token: string): Promise<{ pushEnabled: boolean }> {
  return apiRequest<{ pushEnabled: boolean }>('/api/users/me/push', { token });
}

export function setPushEnabled(token: string, pushEnabled: boolean): Promise<{ pushEnabled: boolean }> {
  return apiRequest<{ pushEnabled: boolean }>('/api/users/me/push', {
    method: 'PUT',
    token,
    body: JSON.stringify({ pushEnabled }),
  });
}

/** Тестовый FCM себе (только super_admin). */
export function requestTestPush(token: string): Promise<{ sent: number; requestedAtMsk: string }> {
  return apiRequest<{ sent: number; requestedAtMsk: string }>('/api/users/me/push/test', {
    method: 'POST',
    token,
  });
}

export function registerDeviceToken(token: string, fcmToken: string, platform: 'android' = 'android'): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>('/api/users/me/device-tokens', {
    method: 'PUT',
    token,
    body: JSON.stringify({ token: fcmToken, platform }),
  });
}

export function deleteDeviceToken(token: string, fcmToken: string): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>('/api/users/me/device-tokens', {
    method: 'DELETE',
    token,
    body: JSON.stringify({ token: fcmToken }),
  });
}
