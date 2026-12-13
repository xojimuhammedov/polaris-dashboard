import { RiAddLine, RiArrowRightLine, RiBookOpenLine, RiGroupLine, RiStackLine, type RemixiconComponentType } from '@remixicon/react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store';
import { api } from '@/shared/api/client';
import type { DashboardReport } from '@/shared/api/types';
import { formatDate, formatPrice } from '@/shared/lib/utils';
import { ButtonLink } from '@/shared/ui/Button';
import { Badge, Card, CardHeader, PageHeader, Thumb } from '@/shared/ui/Misc';
import { useCourses } from '../courses/api';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const report = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => api.get<DashboardReport>('/reports/dashboard').then((r) => r.data),
    retry: false,
  });
  const recent = useCourses({ page: 1, limit: 5, sort_by: 'created_at', sort_order: 'desc' });
  const r = report.data;

  return (
    <>
      <PageHeader
        title={`Salom, ${user?.full_name.split(' ')[0] ?? ''}!`}
        description="Bugun nima qilamiz? Quyida tezkor amallar va umumiy ko'rsatkichlar."
        actions={
          <ButtonLink to="/courses/new" icon={RiAddLine}>
            Yangi kurs
          </ButtonLink>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={RiBookOpenLine} label="Kurslar" value={r?.learning.courses} sub={r && `${r.learning.published_courses} tasi chop etilgan`} />
        <StatCard icon={RiGroupLine} label="O'quvchilar" value={r?.students.total} sub={r && `+${r.students.new_7d} so'nggi 7 kunda`} />
        <StatCard icon={RiStackLine} label="Tugatilgan darslar" value={r?.learning.lessons_completed_7d} sub="so'nggi 7 kunda" />
        <StatCard
          icon={RiGroupLine}
          label="Faol o'quvchilar"
          value={r?.students.active_7d}
          sub={r && `Test o'rtachasi: ${Math.round(r.learning.average_test_percent_30d ?? 0)}%`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="So'nggi kurslar"
            actions={
              <Link to="/courses" className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
                Barchasi <RiArrowRightLine size={16} />
              </Link>
            }
          />
          {recent.data?.data.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.data.data.map((c) => (
                <li key={c.id}>
                  <Link to={`/courses/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/70">
                    <Thumb src={c.cover_url} icon={RiBookOpenLine} className="size-10" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">{c.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatPrice(c.price)} · {formatDate(c.created_at)}
                      </div>
                    </div>
                    {c.is_published ? <Badge tone="green">Chop etilgan</Badge> : <Badge>Qoralama</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-slate-500">{recent.isPending ? 'Yuklanmoqda…' : "Hali kurs yo'q"}</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Qanday boshlash kerak?" />
          <ol className="space-y-4 p-5 text-sm">
            {[
              ['Kurs yarating', "Nomi, narxi va tavsifini kiriting."],
              ["Modul qo'shing", "Kurs sahifasida kursni bo'limlarga ajrating."],
              ["Darslar qo'shing", "Har modulga video, matn va materiallar bilan dars qo'shing."],
              ['Chop eting', "Kurs sozlamasida «O'quvchilarga ko'rinsin» ni yoqing."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700">
                  {i + 1}
                </span>
                <div>
                  <div className="font-medium text-slate-800">{title}</div>
                  <div className="text-slate-500">{text}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function StatCard({ icon: Icon, label, value, sub }: { icon: RemixiconComponentType; label: string; value?: number; sub?: string | null }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <Icon size={18} />
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold text-slate-900 tabular-nums">{value ?? '—'}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Card>
  );
}
