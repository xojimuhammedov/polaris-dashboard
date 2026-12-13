import { RiAddLine, RiBookOpenLine, RiDeleteBinLine, RiEditLine, RiSearchLine } from '@remixicon/react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import type { Course } from '@/shared/api/types';
import { useDebouncedValue } from '@/shared/lib/useDebounce';
import { formatDate, formatPrice, noop } from '@/shared/lib/utils';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { confirm } from '@/shared/ui/Confirm';
import { Input } from '@/shared/ui/Form';
import { Badge, Card, EmptyState, PageHeader, Pagination, Thumb } from '@/shared/ui/Misc';
import { PageLoader } from '@/shared/ui/Spinner';
import { useCourses, useDeleteCourse } from './api';

const SORTS = [
  { value: 'created_at:desc', label: 'Avval yangilari' },
  { value: 'created_at:asc', label: 'Avval eskilari' },
  { value: 'title:asc', label: 'Nomi (A–Z)' },
  { value: 'price:desc', label: 'Narxi (qimmat)' },
  { value: 'price:asc', label: 'Narxi (arzon)' },
];

export function CoursesPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  const sort = params.get('sort') ?? 'created_at:desc';
  const [search, setSearch] = useState(params.get('q') ?? '');
  const debounced = useDebouncedValue(search.trim(), 400);
  const [sort_by, sort_order] = sort.split(':') as [string, 'asc' | 'desc'];

  const { data, isPending, isFetching } = useCourses({ page, limit: 12, search: debounced || undefined, sort_by, sort_order });

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Kurslar"
        description="Kurs yarating, so'ng ichiga modul va darslar qo'shing."
        actions={
          <ButtonLink to="/courses/new" icon={RiAddLine}>
            Yangi kurs
          </ButtonLink>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <div className="relative flex-1">
            <RiSearchLine size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                update({ q: e.target.value || null, page: null });
              }}
              placeholder="Kurs nomi bo'yicha qidirish…"
              className="pl-9"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value, page: null })}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-primary-500 focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {isPending ? (
          <PageLoader />
        ) : !data?.data.length ? (
          <EmptyState
            icon={RiBookOpenLine}
            title={debounced ? 'Hech narsa topilmadi' : "Hali kurs yo'q"}
            description={debounced ? "Boshqa so'z bilan qidirib ko'ring." : 'Birinchi kursni yarating — keyin unga modul va darslar qo‘shasiz.'}
            action={
              !debounced && (
                <ButtonLink to="/courses/new" icon={RiAddLine}>
                  Kurs yaratish
                </ButtonLink>
              )
            }
          />
        ) : (
          <div className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <ul className="divide-y divide-slate-100">
              {data.data.map((course) => (
                <CourseRow key={course.id} course={course} />
              ))}
            </ul>
            <Pagination meta={data.meta} onChange={(p) => update({ page: String(p) })} />
          </div>
        )}
      </Card>
    </>
  );
}

function CourseRow({ course }: { course: Course }) {
  const navigate = useNavigate();
  const remove = useDeleteCourse();

  const onDelete = async () => {
    const ok = await confirm({
      title: 'Kursni o‘chirish',
      description: `"${course.title}" kursi uning barcha modullari, darslari va o'quvchilar progressi bilan birga o'chiriladi. Bu amalni qaytarib bo'lmaydi.`,
      confirmText: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    await remove.mutateAsync(course.id);
    toast.success("Kurs o'chirildi");
  };

  return (
    <li className="group flex items-center gap-4 px-4 py-3.5 hover:bg-slate-50/70 sm:px-5">
      <Thumb src={course.cover_url} icon={RiBookOpenLine} className="size-14 sm:w-20" />
      <Link to={`/courses/${course.id}`} className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium text-slate-900 group-hover:text-primary-700">{course.title}</span>
          {course.is_published ? <Badge tone="green">Chop etilgan</Badge> : <Badge>Qoralama</Badge>}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{formatPrice(course.price)}</span>
          {course.modules_count != null && <span>{course.modules_count} ta modul</span>}
          {course.lessons_count != null && <span>{course.lessons_count} ta dars</span>}
          <span>Yaratilgan: {formatDate(course.created_at)}</span>
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="icon-sm" icon={RiEditLine} title="Tahrirlash" aria-label="Tahrirlash" onClick={() => navigate(`/courses/${course.id}/edit`)} />
        <Button
          variant="danger-ghost"
          size="icon-sm"
          icon={RiDeleteBinLine}
          title="O'chirish"
          aria-label="O'chirish"
          loading={remove.isPending}
          onClick={() => onDelete().catch(noop)}
        />
      </div>
    </li>
  );
}
