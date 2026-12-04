import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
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
  hydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  clearError: () => void;
};

async function readToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

async function writeToken(token: string | null): Promise<void> {
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

async function readCachedUser(): Promise<AuthUser | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

async function writeCachedUser(user: AuthUser | null): Promise<void> {
  try {
    if (user) {
      await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      await AsyncStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  loading: true,
  hydrated: false,
  error: null,

  clearError: () => set({ error: null }),

  setUser: (user) => {
    set({ user });
    void writeCachedUser(user);
  },

  hydrate: async () => {
    set({ loading: true, error: null });
    const token = await readToken();
    if (!token) {
      await writeCachedUser(null);
      set({ token: null, user: null, loading: false, hydrated: true });
      return;
    }

    const cachedUser = await readCachedUser();
    // Сразу показываем сессию из кэша — без сети не разлогиниваем
    set({ token, user: cachedUser, loading: Boolean(!cachedUser), hydrated: true });

    try {
      const user = await fetchMe(token);
      await writeCachedUser(user);
      set({ token, user, loading: false });
    } catch (error) {
      if (isAuthExpiredError(error)) {
        await writeToken(null);
        await writeCachedUser(null);
        set({ token: null, user: null, loading: false });
        return;
      }
      // Сеть / 5xx / таймаут: оставляем token + кэш user
      set({ token, user: get().user ?? cachedUser, loading: false });
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const result = await loginRequest(email, password);
      await writeToken(result.accessToken);
      await writeCachedUser(result.user);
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
      await writeToken(result.accessToken);
      await writeCachedUser(result.user);
      set({ token: result.accessToken, user: result.user, loading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось зарегистрироваться';
      set({ loading: false, error: message });
      throw error;
    }
  },

  logout: async () => {
    await writeToken(null);
    await writeCachedUser(null);
    set({ token: null, user: null, error: null });
  },
}));
