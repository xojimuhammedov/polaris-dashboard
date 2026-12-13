import { RiCompassDiscoverLine } from '@remixicon/react';
import { createBrowserRouter } from 'react-router-dom';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { GuestOnly, RequireAuth } from '@/features/auth/guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { CourseDetailPage } from '@/features/courses/CourseDetailPage';
import { CourseFormPage } from '@/features/courses/CourseFormPage';
import { CoursesPage } from '@/features/courses/CoursesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LessonCreatePage } from '@/features/lessons/LessonCreatePage';
import { LessonEditPage } from '@/features/lessons/LessonEditPage';
import { ModulesPage } from '@/features/modules/ModulesPage';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ButtonLink } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/Misc';

function NotFound() {
  return (
    <EmptyState
      icon={RiCompassDiscoverLine}
      title="Sahifa topilmadi"
      description="Siz izlagan sahifa mavjud emas yoki ko'chirilgan."
      action={<ButtonLink to="/">Bosh sahifaga</ButtonLink>}
      className="min-h-[60vh]"
    />
  );
}

export const router = createBrowserRouter(
  [
    {
      element: <GuestOnly />,
      children: [
        {
          element: <AuthLayout />,
          children: [
            { path: '/login', element: <LoginPage /> },
            { path: '/forgot-password', element: <ForgotPasswordPage /> },
          ],
        },
      ],
    },
    {
      element: <RequireAuth />,
      children: [
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: '/courses', element: <CoursesPage /> },
            { path: '/courses/new', element: <CourseFormPage /> },
            { path: '/courses/:courseId', element: <CourseDetailPage /> },
            { path: '/courses/:courseId/edit', element: <CourseFormPage /> },
            { path: '/courses/:courseId/modules/:moduleId/lessons/new', element: <LessonCreatePage /> },
            { path: '/lessons/:lessonId', element: <LessonEditPage /> },
            { path: '/modules', element: <ModulesPage /> },
            { path: '*', element: <NotFound /> },
          ],
        },
      ],
    },
  ],
  // GitHub Pages kabi ichki papkada ishlash uchun
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
