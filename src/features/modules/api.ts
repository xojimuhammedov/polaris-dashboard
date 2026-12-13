import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { runSequential } from '@/shared/lib/utils';
import type { CourseModule, ListParams, Paginated } from '@/shared/api/types';
import { courseKeys } from '../courses/api';

export interface ModuleCreateBody {
  course_id: string;
  title: string;
  description: string | null;
  image_upload_id: string;
  file_upload_ids?: string[];
  position?: number;
}

/** PATCH: faqat o'zgargan maydonlar yuboriladi (file_upload_ids joriy fayllarni to'liq almashtiradi!) */
export type ModuleUpdateBody = Partial<Omit<ModuleCreateBody, 'course_id'>>;

export const moduleKeys = {
  all: ['modules'] as const,
  list: (params: ListParams) => ['modules', 'list', params] as const,
  detail: (id: string) => ['modules', 'detail', id] as const,
};

export const modulesApi = {
  list: (params: ListParams) => api.get<Paginated<CourseModule>>('/modules', { params }).then((r) => r.data),
  get: (id: string) => api.get<CourseModule>(`/modules/${id}`).then((r) => r.data),
  create: (body: ModuleCreateBody) => api.post<CourseModule>('/modules', body).then((r) => r.data),
  update: (id: string, body: ModuleUpdateBody) =>
    api.patch<CourseModule>(`/modules/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/modules/${id}`),
};

export function useModules(params: ListParams) {
  return useQuery({
    queryKey: moduleKeys.list(params),
    queryFn: () => modulesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useModule(id: string | undefined) {
  return useQuery({ queryKey: moduleKeys.detail(id ?? ''), queryFn: () => modulesApi.get(id as string), enabled: !!id });
}

function useInvalidateStructure() {
  const qc = useQueryClient();
  // Promise qaytaradi: mutatsiya yangi ma'lumot kelguncha tugamaydi (sakrash bo'lmaydi)
  return () =>
    Promise.all([qc.invalidateQueries({ queryKey: courseKeys.all }), qc.invalidateQueries({ queryKey: moduleKeys.all })]);
}

export function useCreateModule() {
  const invalidate = useInvalidateStructure();
  return useMutation({ mutationFn: modulesApi.create, onSuccess: invalidate });
}

export function useUpdateModule() {
  const invalidate = useInvalidateStructure();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ModuleUpdateBody }) => modulesApi.update(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteModule() {
  const invalidate = useInvalidateStructure();
  return useMutation({ mutationFn: modulesApi.remove, onSuccess: invalidate });
}

/** Modullar tartibini saqlash: faqat joyi o'zgarganlari PATCH qilinadi */
export function useReorderModules() {
  const invalidate = useInvalidateStructure();
  return useMutation({
    mutationFn: (changes: { id: string; position: number }[]) =>
      runSequential(changes, (c) => modulesApi.update(c.id, { position: c.position })),
    onSettled: invalidate,
  });
}
