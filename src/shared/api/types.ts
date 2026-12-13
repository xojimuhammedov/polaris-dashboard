// API javoblaridagi tiplar (api-reference.md asosida, maydonlar snake_case)

export type Role = 'USER' | 'ADMIN' | 'SUPER_ADMIN';

export interface User {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: Role;
  is_active: boolean;
  last_login_at: string | null;
  phone_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_expires_in: number;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

/** Kurs/modul/darsga biriktirilgan fayl */
export interface FileRef {
  upload_id: string;
  file_name: string;
  mime_type: string;
  size: number;
  url: string;
  url_expires_at: string;
}

export interface Upload {
  id: string;
  file_name: string;
  mime_type: string;
  size: number;
  status: 'PENDING' | 'READY' | string;
  url: string;
  url_expires_at: string;
  attached: boolean;
  created_at: string;
}

export interface Course {
  id: string;
  slug: string | null;
  title: string;
  subtitle: string | null;
  description: string | null;
  cover_url: string | null;
  price: number;
  learning_outcomes: string[];
  test_weight: number;
  certificate_min_score: number;
  installment_months: number[];
  is_published: boolean;
  created_at: string;
  updated_at: string;
  modules_count?: number;
  lessons_count?: number;
  total_video_seconds?: number;
}

export interface TestSummary {
  id: string;
  kind: 'LESSON' | 'MODULE';
  title: string;
  total_points: number;
  pass_score: number;
  max_attempts: number;
  question_count: number;
}

export interface LessonOutline {
  id: string;
  title: string;
  position: number;
  has_video?: boolean;
  video_duration?: number | null;
  has_test?: boolean;
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  image: FileRef | null;
  files: FileRef[];
  position: number;
  created_at: string;
  updated_at: string;
  lessons?: LessonOutline[];
  lessons_count?: number;
  test?: TestSummary | null;
}

export interface CourseDetail extends Course {
  modules: CourseModule[];
}

export type HlsStatus = 'NONE' | 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface LessonVideo {
  id: string;
  lesson_id: string;
  source: 'UPLOAD' | 'URL' | string;
  upload_id: string | null;
  title: string | null;
  file_name: string | null;
  mime_type: string | null;
  size: number | null;
  duration: number | null;
  url: string;
  url_expires_at: string | null;
  hls_status: HlsStatus;
  hls_url: string | null;
}

export type MaterialType = 'IMAGE' | 'FILE';

export interface LessonMaterial {
  id: string;
  lesson_id: string;
  type: MaterialType;
  source: string;
  upload_id: string;
  title: string | null;
  file_name: string;
  mime_type: string;
  size: number;
  position: number;
  url: string;
  url_expires_at: string;
}

export interface LessonDetail {
  id: string;
  module_id: string;
  title: string;
  description: string | null;
  content: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  video: LessonVideo | null;
  materials: LessonMaterial[];
  test: TestSummary | null;
}

export interface DashboardReport {
  students: { total: number; active_7d: number; new_7d: number; new_30d: number; blocked: number };
  learning: {
    courses: number;
    published_courses: number;
    lessons_completed_7d: number;
    test_attempts_7d: number;
    average_test_percent_30d: number;
  };
  registrations_30d: { date: string; count: number }[];
}
