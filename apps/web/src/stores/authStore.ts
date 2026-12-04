import { create } from 'zustand';
import { isAuthExpiredError } from '@/api/client';
import { fetchMe, login as loginRequest, register as registerRequest } from '@/api/endpoints';
import type { AuthUser } from '@/api/types';

const TOKEN_KEY = 'loto.accessToken';
const USER_CACHE_KEY = 'loto.user.cache';

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: AuthUser | null) => void;
  clearError: () => void;
};

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function readCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore
  }
}

function clearSessionStorage(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
  } catch {
    // ignore
  }
}

const initialToken = readStoredToken();
const initialUser = initialToken ? readCachedUser() : null;

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initialToken,
  user: initialUser,
  loading: Boolean(initialToken),
  error: null,

  clearError: () => set({ error: null }),

  setUser: (user) => {
    writeCachedUser(user);
    set({ user });
  },

  hydrate: async () => {
    const token = get().token;
    if (!token) {
      writeCachedUser(null);
      set({ loading: false, user: null });
      return;
    }

    const cachedUser = get().user ?? readCachedUser();
    if (cachedUser) {
      set({ user: cachedUser, loading: false });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const user = await fetchMe(token);
      writeCachedUser(user);
      set({ token, user, loading: false });
    } catch (error) {
      if (isAuthExpiredError(error)) {
        clearSessionStorage();
        set({ token: null, user: null, loading: false });
        return;
      }
      // Сеть / 5xx / таймаут: оставляем JWT и кэш профиля
      set({ token, user: get().user ?? cachedUser, loading: false });
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const result = await loginRequest(email, password);
      localStorage.setItem(TOKEN_KEY, result.accessToken);
      writeCachedUser(result.user);
      set({ token: result.accessToken, user: result.user, loading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось войти';
      set({ loading: false, error: message });
      throw error;
    }
  },

  register: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const result = await registerRequest(email, password);
      localStorage.setItem(TOKEN_KEY, result.accessToken);
      writeCachedUser(result.user);
      set({ token: result.accessToken, user: result.user, loading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось зарегистрироваться';
      set({ loading: false, error: message });
      throw error;
    }
  },

  logout: () => {
    clearSessionStorage();
    set({ token: null, user: null, error: null });
  },
}));
