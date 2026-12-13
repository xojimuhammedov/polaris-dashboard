import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { runSequential } from '@/shared/lib/utils';
import type { LessonDetail, LessonMaterial, MaterialType } from '@/shared/api/types';
import { courseKeys } from '../courses/api';

export type LessonVideoInput =
  | { upload_id: string; title?: string | null; duration?: number | null }
  | { url: string; title?: string | null; duration?: number | null };

export interface LessonCreateBody {
  module_id: string;
  title: string;
  description?: string | null;
  content?: string | null;
  position?: number;
  video?: LessonVideoInput | null;
  image_upload_ids?: string[];
  file_upload_ids?: string[];
}

/**
 * PATCH: faqat kerakli maydonlarni yuboring.
 * `video: null` videoni o'chiradi, `image_upload_ids` / `file_upload_ids` joriylarini to'liq almashtiradi.
 */
export type LessonUpdateBody = Partial<Omit<LessonCreateBody, 'module_id'>>;

export const lessonKeys = {
  detail: (id: string) => ['lessons', 'detail', id] as const,
};

export const lessonsApi = {
  get: (id: string) => api.get<LessonDetail>(`/lessons/${id}`).then((r) => r.data),
  create: (body: LessonCreateBody) => api.post<LessonDetail>('/lessons', body).then((r) => r.data),
  update: (id: string, body: LessonUpdateBody) => api.patch<LessonDetail>(`/lessons/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/lessons/${id}`),
  restartHls: (id: string) => api.post(`/lessons/${id}/video/hls`),
  reorderMaterials: (id: string, material_ids: string[]) =>
    api.put<LessonMaterial[]>(`/lessons/${id}/materials/order`, { material_ids }).then((r) => r.data),
  updateMaterial: (materialId: string, body: { title?: string | null; type?: MaterialType }) =>
    api.patch<LessonMaterial>(`/lessons/materials/${materialId}`, body).then((r) => r.data),
  removeMaterial: (materialId: string) => api.delete(`/lessons/materials/${materialId}`),
};

export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: lessonKeys.detail(id ?? ''),
    queryFn: () => lessonsApi.get(id as string),
    enabled: !!id,
    // Video tayyorlanayotgan bo'lsa holatni har 5 soniyada yangilaymiz
    refetchInterval: (q) => (['PENDING', 'PROCESSING'].includes(q.state.data?.video?.hls_status ?? '') ? 5000 : false),
  });
}

/** Dars o'zgarganda kurs tuzilmasi va dars sahifasi yangilanadi */
function useInvalidate() {
  const qc = useQueryClient();
  return (lessonId?: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: courseKeys.all }),
      lessonId ? qc.invalidateQueries({ queryKey: lessonKeys.detail(lessonId) }) : null,
    ]);
}

export function useCreateLesson() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: lessonsApi.create, onSuccess: () => invalidate() });
}

export function useUpdateLesson(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: LessonUpdateBody) => lessonsApi.update(id, body),
    onSuccess: () => invalidate(id),
  });
}

export function useDeleteLesson() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: lessonsApi.remove, onSuccess: () => invalidate() });
}

export function useReorderLessons() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (changes: { id: string; position: number }[]) =>
      runSequential(changes, (c) => lessonsApi.update(c.id, { position: c.position })),
    onSettled: () => invalidate(),
  });
}

export function useRestartHls(id: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => lessonsApi.restartHls(id), onSuccess: () => invalidate(id) });
}

export function useReorderMaterials(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (ids: string[]) => lessonsApi.reorderMaterials(id, ids),
    onSettled: () => invalidate(id),
  });
}

export function useUpdateMaterial(lessonId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { title?: string | null; type?: MaterialType } }) =>
      lessonsApi.updateMaterial(id, body),
    onSuccess: () => invalidate(lessonId),
  });
}

export function useDeleteMaterial(lessonId: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: lessonsApi.removeMaterial, onSuccess: () => invalidate(lessonId) });
}
