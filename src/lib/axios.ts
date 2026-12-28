import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { auth } from '@/stores/authStore';
import type { ErrorResponse, AuthReissueResponse } from '@/types/api';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

const NO_AUTH_PATHS = [
  '/api/auth/reissue',
  '/api/auth/logout',
  '/api/users/nickname-availability',
  '/api/oauth/signup',
  '/api/clubs',
];

function isNoAuthRequest(url?: string): boolean {
  if (!url) return false;
  return NO_AUTH_PATHS.some((p) => url.startsWith(p) || url.endsWith(p));
}

api.interceptors.request.use((cfg) => {
  if (isNoAuthRequest(cfg.url)) {
    if (cfg.headers && 'Authorization' in cfg.headers) {
      delete (cfg.headers as Record<string, unknown>).Authorization;
    }
    return cfg;
  }
  const access = auth.getAccessToken();
  if (access && cfg.headers) {
    cfg.headers.Authorization = `Bearer ${access}`;
  }
  return cfg;
});

let refreshing: Promise<string> | null = null;

export async function reissueAccessToken(): Promise<string> {
  try {
    const { data } = await axios.post<AuthReissueResponse>(
      `${API_BASE_URL}/api/auth/reissue`,
      null,
      { withCredentials: true },
    );
    auth.setAccessToken(data.accessToken);
    return auth.getAccessToken() ?? data.accessToken;
  } catch (err) {
    // 401 is expected if refresh token is missing/expired. Do not throw to avoid noisy logs.
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      auth.clear();
      throw err;
    }
    throw err;
  }
}

const refreshAccessToken = reissueAccessToken;

api.interceptors.response.use(
  (r) => r,
  async (err: AxiosError<ErrorResponse>) => {
    const status = err.response?.status;
    const original = err.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? '';
    const isAuthEndpoint = url.includes('/api/auth/');

    if (status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        refreshing ??= refreshAccessToken().finally(() => {
          setTimeout(() => (refreshing = null), 0);
        });
        const token = await refreshing;
        original.headers = {
          ...(original.headers ?? {}),
          Authorization: `Bearer ${token}`,
        };
        return api(original);
      } catch {
        auth.clear();
        if (location.pathname !== '/login') location.href = '/login';
      }
    }
    return Promise.reject(err);
  },
);

export function getErrorCode(err: unknown): string | undefined {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as ErrorResponse | undefined)?.code;
  }
  return undefined;
}

export function getErrorMessage(err: unknown, fallback = '요청을 처리하지 못했습니다.'): string {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as ErrorResponse | undefined)?.message ?? fallback;
  }
  return fallback;
}
