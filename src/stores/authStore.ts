import { create } from 'zustand';

export type AuthStatus = 'pending' | 'ready';

type AuthState = {
  accessToken: string | null;
  status: AuthStatus;
  setAccessToken: (token: string | null | undefined) => void;
  setReady: () => void;
  clear: () => void;
};

function sanitize(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  let trimmed = value.trim();
  while (/^Bearer\s+/i.test(trimmed)) {
    trimmed = trimmed.replace(/^Bearer\s+/i, '').trim();
  }
  trimmed = trimmed.replace(/[\s\r\n]+/g, '');
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
  return trimmed;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  status: 'pending',
  setAccessToken: (token) => set({ accessToken: sanitize(token) }),
  setReady: () => set({ status: 'ready' }),
  clear: () => set({ accessToken: null }),
}));

export const auth = {
  getAccessToken: () => useAuthStore.getState().accessToken,
  setAccessToken: (t: string | null | undefined) =>
    useAuthStore.getState().setAccessToken(t),
  clear: () => useAuthStore.getState().clear(),
  setReady: () => useAuthStore.getState().setReady(),
  getStatus: () => useAuthStore.getState().status,
};

export const useIsAuthenticated = () =>
  useAuthStore((s) => s.accessToken !== null);

export const useAuthReady = () => useAuthStore((s) => s.status === 'ready');
