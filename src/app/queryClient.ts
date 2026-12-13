import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getErrorStatus } from '@/shared/api/errors';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { silent?: boolean };
  }
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // 4xx xatolarda qayta urinmaymiz
      retry: (count, error) => {
        const status = getErrorStatus(error);
        return !(status && status >= 400 && status < 500) && count < 2;
      },
    },
  },
  // Barcha mutatsiya xatolari avtomatik toast bo'lib chiqadi (meta.silent bo'lmasa)
  mutationCache: new MutationCache({
    onError: (error, _v, _c, mutation) => {
      if (!mutation.meta?.silent) toast.error(getErrorMessage(error));
    },
  }),
  queryCache: new QueryCache({
    onError: (error, query) => {
      const status = getErrorStatus(error);
      // 401 interceptor tomonidan, 404 sahifaning o'zida ko'rsatiladi
      if (status !== 401 && status !== 404 && query.state.data === undefined && query.queryKey[0] !== 'reports') {
        toast.error(getErrorMessage(error));
      }
    },
  }),
});
