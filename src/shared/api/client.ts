import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/features/auth/store';
import type { AuthTokens } from './types';

export const API_URL: string = import.meta.env.VITE_API_URL || 'https://back.polarisguide.uz/api/v1';

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// Bir vaqtda kelgan bir nechta 401 uchun faqat BITTA refresh so'rovi yuboriladi.
let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const refreshToken = useAuthStore.getState().refreshToken;
    refreshPromise = (
      refreshToken
        ? axios
            .post<AuthTokens | { tokens: AuthTokens }>(`${API_URL}/auth/refresh`, { refresh_token: refreshToken })
            .then(({ data }) => {
              const tokens = 'tokens' in data ? data.tokens : data;
              useAuthStore.getState().setTokens(tokens); // rotation: yangi refresh tokenni saqlaymiz
              return tokens.access_token;
            })
        : Promise.reject(new Error('No refresh token'))
    ).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.set('Authorization', `Bearer ${token}`);
        return api(original);
      } catch {
        // Refresh ishlamadi: sessiyani tozalaymiz, RequireAuth login sahifasiga olib o'tadi
        useAuthStore.getState().clear();
      }
    }
    return Promise.reject(error);
  },
);
