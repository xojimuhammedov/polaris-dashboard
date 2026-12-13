import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { AuthResponse, User } from '@/shared/api/types';
import { useAuthStore } from './store';

export interface LoginBody {
  phone: string;
  password: string;
}

export interface ForgotResponse {
  expires_in: number;
  resend_in: number;
  debug_code?: string;
}

export const authApi = {
  login: (body: LoginBody) => api.post<AuthResponse>('/auth/login', body).then((r) => r.data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<User>('/users/me').then((r) => r.data),
  forgot: (phone: string) => api.post<ForgotResponse>('/auth/password/forgot', { phone }).then((r) => r.data),
  reset: (body: { phone: string; code: string; new_password: string }) => api.post('/auth/password/reset', body),
};

export function useMe(enabled: boolean) {
  return useQuery({ queryKey: ['me'], queryFn: authApi.me, enabled, staleTime: 5 * 60_000 });
}

export function useLogin() {
  return useMutation({ mutationFn: authApi.login, meta: { silent: true } });
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout();
      } catch {
        // server javob bermasa ham lokal sessiyani yopamiz
      }
    },
    onSettled: () => useAuthStore.getState().clear(),
    meta: { silent: true },
  });
}
