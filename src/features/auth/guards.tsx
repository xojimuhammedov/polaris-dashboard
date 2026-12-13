import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorStatus } from '@/shared/api/errors';
import { PageLoader } from '@/shared/ui/Spinner';
import { useMe } from './api';
import { isAdminRole, useAuthStore } from './store';

/** Faqat tizimga kirgan ADMIN / SUPER_ADMIN uchun */
export function RequireAuth() {
  const location = useLocation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const me = useMe(!!accessToken);

  useEffect(() => {
    if (me.data) {
      if (isAdminRole(me.data.role) && me.data.is_active) {
        useAuthStore.getState().setUser(me.data);
      } else {
        toast.error('Bu panelga faqat administratorlar kira oladi');
        useAuthStore.getState().clear();
      }
    }
  }, [me.data]);

  useEffect(() => {
    const status = getErrorStatus(me.error);
    if (status === 401 || status === 403) useAuthStore.getState().clear();
  }, [me.error]);

  if (!accessToken) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!user && me.isPending) return <PageLoader label="Tekshirilmoqda…" />;
  return <Outlet />;
}

/** Login sahifalari: tizimga kirgan bo'lsa bosh sahifaga */
export function GuestOnly() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  if (accessToken && user) return <Navigate to="/" replace />;
  return <Outlet />;
}
