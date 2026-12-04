import type { ApiErrorBody } from '@/api/types';

/**
 * Локально: EXPO_PUBLIC_API_URL=http://localhost:3000
 * На устройстве (Expo Go): IP машины в LAN, напр. http://192.168.1.10:3000
 */
const API_URL = String(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Таймаут HTTP-запросов к API. */
export const REQUEST_TIMEOUT_MS = 15_000;

export function getApiBaseUrl(): string {
  return API_URL;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export type NetworkErrorKind = 'offline' | 'timeout' | 'server';

/** Сеть / таймаут / 5xx — не повод разлогинивать. */
export class NetworkError extends Error {
  kind: NetworkErrorKind;

  constructor(kind: NetworkErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = 'NetworkError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

/** Логаут только при явном отказе авторизации с бэка. */
export function isAuthExpiredError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function isConnectivityError(error: unknown): boolean {
  return isNetworkError(error) || isLikelyRawNetworkFailure(error);
}

export function getConnectivityMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return error.message;
  }
  if (isLikelyRawNetworkFailure(error)) {
    return classifyRawNetworkFailure(error).message;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return 'Нет связи с сервером. Проверьте интернет.';
}

function pickMessage(body: ApiErrorBody | null, fallback: string): string {
  if (!body?.message) {
    return fallback;
  }
  if (Array.isArray(body.message)) {
    return body.message.join('; ');
  }
  return body.message;
}

function isLikelyRawNetworkFailure(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === 'AbortError') {
    return true;
  }
  const msg = error.message.toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('fetch failed') ||
    msg.includes('unknownhost') ||
    msg.includes('unable to resolve host') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('internet connection')
  );
}

function classifyRawNetworkFailure(error: unknown): NetworkError {
  if (error instanceof Error && error.name === 'AbortError') {
    return new NetworkError('timeout', 'Превышено время ожидания. Попробуйте ещё раз.');
  }
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('aborted')) {
    return new NetworkError('timeout', 'Превышено время ожидания. Попробуйте ещё раз.');
  }
  return new NetworkError('offline', 'Нет связи с сервером. Проверьте интернет.');
}

export async function apiRequest<T>(path: string, options: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  // Если вызывающий уже передал signal — комбинируем с таймаутом
  const outerSignal = rest.signal;
  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) {
      controller.abort();
    } else {
      outerSignal.addEventListener('abort', onOuterAbort);
    }
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    if (!response.ok) {
      if (response.status >= 500) {
        throw new NetworkError('server', 'Сервер временно недоступен.');
      }
      let body: ApiErrorBody | null = null;
      try {
        body = (await response.json()) as ApiErrorBody;
      } catch {
        body = null;
      }
      throw new ApiError(response.status, pickMessage(body, `Ошибка запроса (${response.status})`));
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError || error instanceof NetworkError) {
      throw error;
    }
    throw classifyRawNetworkFailure(error);
  } finally {
    clearTimeout(timeoutId);
    if (outerSignal) {
      outerSignal.removeEventListener('abort', onOuterAbort);
    }
  }
}
