import { create } from 'zustand';
import { getBrowserNotifyPermission, requestBrowserNotifyPermission, type BrowserNotifyPermission } from '@/utils/browserNotifications';

const BANNER_DISMISS_KEY = 'loto-browser-notify-banner-dismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(BANNER_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

type BrowserNotifyState = {
  permission: BrowserNotifyPermission;
  /** Был хотя бы один lottery:signal для авторизованного (в этой сессии). */
  signalSeen: boolean;
  bannerDismissed: boolean;
  refreshPermission: () => void;
  markSignalSeen: () => void;
  dismissBanner: () => void;
  requestPermission: () => Promise<BrowserNotifyPermission>;
};

export const useBrowserNotifyStore = create<BrowserNotifyState>((set, get) => ({
  permission: typeof window !== 'undefined' ? getBrowserNotifyPermission() : 'unsupported',
  signalSeen: false,
  bannerDismissed: typeof window !== 'undefined' ? readDismissed() : false,

  refreshPermission: () => {
    set({ permission: getBrowserNotifyPermission() });
  },

  markSignalSeen: () => {
    if (!get().signalSeen) {
      set({ signalSeen: true });
    }
  },

  dismissBanner: () => {
    try {
      localStorage.setItem(BANNER_DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    set({ bannerDismissed: true });
  },

  requestPermission: async () => {
    const permission = await requestBrowserNotifyPermission();
    set({ permission });
    if (permission === 'granted') {
      get().dismissBanner();
    }
    return permission;
  },
}));
