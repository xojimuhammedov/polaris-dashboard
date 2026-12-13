import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { Course, CourseDetail, ListParams, Paginated } from '@/shared/api/types';

export interface CourseBody {
  title: string;
  slug: string | null;
  subtitle: string | null;
  description: string | null;
  learning_outcomes: string[];
  cover_url: string | null;
  price: number;
  test_weight: number;
  certificate_min_score: number;
  installment_months: number[];
  is_published: boolean;
}

export const courseKeys = {
  all: ['courses'] as const,
  list: (params: ListParams) => ['courses', 'list', params] as const,
  detail: (id: string) => ['courses', 'detail', id] as const,
};

export const coursesApi = {
  list: (params: ListParams) => api.get<Paginated<Course>>('/courses', { params }).then((r) => r.data),
  get: (id: string) => api.get<CourseDetail>(`/courses/${id}`).then((r) => r.data),
  create: (body: CourseBody) => api.post<Course>('/courses', body).then((r) => r.data),
  update: (id: string, body: Partial<CourseBody>) => api.patch<Course>(`/courses/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/courses/${id}`),
};

export function useCourses(params: ListParams) {
  return useQuery({
    queryKey: courseKeys.list(params),
    queryFn: () => coursesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

/** Kurs tanlash ro'yxatlari uchun (100 tagacha) */
export function useAllCourses() {
  return useQuery({
    queryKey: courseKeys.list({ limit: 100, sort_by: 'title', sort_order: 'asc' }),
    queryFn: () => coursesApi.list({ limit: 100, sort_by: 'title', sort_order: 'asc' }),
    staleTime: 60_000,
  });
}

export function useCourse(id: string | undefined) {
  return useQuery({ queryKey: courseKeys.detail(id ?? ''), queryFn: () => coursesApi.get(id as string), enabled: !!id });
}

export function useSaveCourse(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CourseBody) => (id ? coursesApi.update(id, body) : coursesApi.create(body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}

export function useDeleteCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coursesApi.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: courseKeys.all });
      qc.invalidateQueries({ queryKey: ['modules'] });
    },
  });
}
