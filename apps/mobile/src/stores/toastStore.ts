import { create } from 'zustand';

type ToastState = {
  visible: boolean;
  title: string;
  message: string;
  kind: 'green' | 'yellow' | 'info' | 'error';
  show: (input: { title: string; message: string; kind?: ToastState['kind'] }) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  title: '',
  message: '',
  kind: 'info',

  show: ({ title, message, kind = 'info' }) => set({ visible: true, title, message, kind }),
  hide: () => set({ visible: false }),
}));
