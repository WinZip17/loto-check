import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { getConnectivityMessage } from '@/api/client';
import { fetchLotteries } from '@/api/endpoints';
import type { LotteryStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

const CACHE_KEY = 'loto.lotteries.cache';

type LoadOptions = {
  /** Не включать loading (сокет / pull-to-refresh) — без скелетона поверх кэша */
  silent?: boolean;
};

type LotteriesCache = {
  items: LotteryStatus[];
  syncedAt: number | null;
};

type LotteriesState = {
  items: LotteryStatus[];
  syncedAt: number | null;
  loading: boolean;
  error: string | null;
  cacheHydrated: boolean;
  hydrateCache: () => Promise<void>;
  clearError: () => void;
  load: (options?: LoadOptions) => Promise<void>;
};

async function readCache(): Promise<LotteriesCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LotteriesCache;
    if (!Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeCache(items: LotteryStatus[], syncedAt: number | null): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ items, syncedAt }));
  } catch {
    // ignore
  }
}

export const useLotteriesStore = create<LotteriesState>((set, get) => ({
  items: [],
  syncedAt: null,
  loading: false,
  error: null,
  cacheHydrated: false,

  clearError: () => set({ error: null }),

  hydrateCache: async () => {
    if (get().cacheHydrated) return;
    const cached = await readCache();
    if (cached && cached.items.length > 0) {
      set({
        items: cached.items,
        syncedAt: cached.syncedAt,
        cacheHydrated: true,
      });
      return;
    }
    set({ cacheHydrated: true });
  },

  load: async (options) => {
    const silent = Boolean(options?.silent) && get().items.length > 0;
    if (!silent) {
      set({ loading: true, error: null });
    }
    try {
      const token = useAuthStore.getState().token;
      const items = await fetchLotteries(token);
      const syncedAt = Date.now();
      set({ items, syncedAt, loading: false, error: null });
      void writeCache(items, syncedAt);
    } catch (error) {
      const message = getConnectivityMessage(error);
      // Данные не затираем — показываем последний успешный снимок
      set({ loading: false, error: message });
      throw error;
    }
  },
}));
