import { create } from 'zustand';
import type { ReactNode } from 'react';

export type ToastKind = 'info' | 'success' | 'error' | 'chat';

export type Toast = {
  id: number;
  kind: ToastKind;
  message: ReactNode;
};

type ToastState = {
  toasts: Toast[];
  push: (message: ReactNode, kind?: ToastKind) => void;
  dismiss: (id: number) => void;
};

let seq = 1;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, kind = 'info') => {
    const id = seq++;
    set((s) => ({ toasts: [...s.toasts, { id, kind, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000); // Extended slightly for richer content
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  info: (m: ReactNode) => useToastStore.getState().push(m, 'info'),
  success: (m: ReactNode) => useToastStore.getState().push(m, 'success'),
  error: (m: ReactNode) => useToastStore.getState().push(m, 'error'),
  chat: (m: ReactNode) => useToastStore.getState().push(m, 'chat'),
};
