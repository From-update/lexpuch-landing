import axios from 'axios';
import type { ApiEnvelope } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const tokenStore = {
  getAccess: () => localStorage.getItem('lexpunch_access_token'),
  getRefresh: () => localStorage.getItem('lexpunch_refresh_token'),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem('lexpunch_access_token', access);
    localStorage.setItem('lexpunch_refresh_token', refresh);
  },
  clear: () => {
    localStorage.removeItem('lexpunch_access_token');
    localStorage.removeItem('lexpunch_refresh_token');
  },
};

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry && !original.url?.includes('/auth/login')) {
      original._retry = true;
      const rt = tokenStore.getRefresh();
      if (!rt) {
        tokenStore.clear();
        return Promise.reject(error);
      }
      if (!refreshPromise) {
        refreshPromise = axios
          .post<ApiEnvelope<{ accessToken: string; refreshToken: string }>>(`${API_BASE}/auth/refresh`, {
            refreshToken: rt,
          })
          .then((res) => {
            const { accessToken, refreshToken } = res.data.data;
            tokenStore.setTokens(accessToken, refreshToken);
            return accessToken;
          })
          .catch(() => {
            tokenStore.clear();
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Unexpected error occurred.';
}
