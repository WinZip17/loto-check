import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const KEY = 'loto-color-scheme';

export type ColorSchemePreference = 'light' | 'dark';

type ThemeState = {
  scheme: ColorSchemePreference;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setScheme: (scheme: ColorSchemePreference) => Promise<void>;
  toggle: () => Promise<void>;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  scheme: 'light',
  hydrated: false,

  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(KEY);
      if (stored === 'dark' || stored === 'light') {
        set({ scheme: stored, hydrated: true });
        return;
      }
    } catch {
      // ignore
    }
    set({ hydrated: true });
  },

  setScheme: async (scheme) => {
    set({ scheme });
    try {
      await AsyncStorage.setItem(KEY, scheme);
    } catch {
      // ignore
    }
  },

  toggle: async () => {
    const next = get().scheme === 'dark' ? 'light' : 'dark';
    await get().setScheme(next);
  },
}));
