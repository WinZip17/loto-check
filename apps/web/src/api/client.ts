import type { ApiErrorBody } from '@/api/types';

/**
 * Пустая строка = same-origin (prod за nginx: /api и Socket.io на svetloto.ru).
 * Локально в .env: VITE_API_URL=http://localhost:3000
 */
const API_URL = String(import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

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

/** Логаут только при явном отказе авторизации с бэка. */
export function isAuthExpiredError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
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

export async function apiRequest<T>(path: string, options: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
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
}
