import { create } from 'zustand';
import { fetchLotteries } from '@/api/endpoints';
import type { LotteryStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

const CACHE_KEY = 'loto.lotteries.cache';

type LotteriesCache = {
  items: LotteryStatus[];
  syncedAt: number | null;
};

type LoadOptions = {
  /** Не включать loading (сокет / фон) — без скелетона поверх кэша */
  silent?: boolean;
};

type LotteriesState = {
  items: LotteryStatus[];
  /** Date.now() на момент успешной загрузки (для тикающего таймера). */
  syncedAt: number | null;
  loading: boolean;
  error: string | null;
  load: (options?: LoadOptions) => Promise<void>;
};

function readCache(): LotteriesCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LotteriesCache;
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    return {
      items: parsed.items,
      syncedAt: typeof parsed.syncedAt === 'number' ? parsed.syncedAt : null,
    };
  } catch {
    return null;
  }
}

function writeCache(items: LotteryStatus[], syncedAt: number | null): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ items, syncedAt }));
  } catch {
    // ignore quota / private mode
  }
}

const initialCache = readCache();

export const useLotteriesStore = create<LotteriesState>((set, get) => ({
  items: initialCache?.items ?? [],
  syncedAt: initialCache?.syncedAt ?? null,
  loading: false,
  error: null,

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
      writeCache(items, syncedAt);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось загрузить лотереи';
      // Кэш не затираем — остаётся последний успешный снимок
      set({ loading: false, error: message });
    }
  },
}));
