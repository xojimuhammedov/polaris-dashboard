import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { queryClient } from '@/app/queryClient';
import type { AuthTokens, Role, User } from '@/shared/api/types';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  setSession: (user: User, tokens: AuthTokens) => void;
  setTokens: (tokens: AuthTokens) => void;
  setUser: (user: User) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (user, tokens) =>
        set({ user, accessToken: tokens.access_token, refreshToken: tokens.refresh_token }),
      setTokens: (tokens) => set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token }),
      setUser: (user) => set({ user }),
      clear: () => {
        set({ user: null, accessToken: null, refreshToken: null });
        // Boshqa admin kirganda eski foydalanuvchi ma'lumotlari ko'rinmasligi uchun
        queryClient.clear();
      },
    }),
    { name: 'polaris-admin-auth' },
  ),
);

const ADMIN_ROLES: Role[] = ['ADMIN', 'SUPER_ADMIN'];
export const isAdminRole = (role?: Role | null) => !!role && ADMIN_ROLES.includes(role);

export const ROLE_LABELS: Record<Role, string> = {
  USER: "O'quvchi",
  ADMIN: 'Administrator',
  SUPER_ADMIN: 'Bosh administrator',
};
