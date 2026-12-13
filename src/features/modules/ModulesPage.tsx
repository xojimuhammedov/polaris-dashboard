import { RiArrowRightSLine, RiSearchLine, RiStackLine } from '@remixicon/react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDebouncedValue } from '@/shared/lib/useDebounce';
import { formatDate } from '@/shared/lib/utils';
import { ButtonLink } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Form';
import { Badge, Card, EmptyState, PageHeader, Pagination, Thumb } from '@/shared/ui/Misc';
import { PageLoader } from '@/shared/ui/Spinner';
import { useAllCourses } from '../courses/api';
import { useModules } from './api';

/** Barcha kurslardagi modullar ro'yxati. Tahrirlash kurs sahifasida bajariladi. */
export function ModulesPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 400);
  const { data, isPending, isFetching } = useModules({ page, limit: 20, search: debounced || undefined });
  const courses = useAllCourses();
  const courseTitle = (id: string) => courses.data?.data.find((c) => c.id === id)?.title;

  return (
    <>
      <PageHeader
        title="Modullar"
        description="Barcha kurslardagi modullar. Modul qo'shish, tahrirlash va darslar — kurs sahifasida."
        actions={
          <ButtonLink to="/courses" variant="secondary">
            Kurslarga o'tish
          </ButtonLink>
        }
      />
      <Card>
        <div className="border-b border-slate-100 p-4">
          <div className="relative">
            <RiSearchLine size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setParams({}, { replace: true });
              }}
              placeholder="Modul nomi bo'yicha qidirish…"
              className="pl-9"
            />
          </div>
        </div>
        {isPending ? (
          <PageLoader />
        ) : !data?.data.length ? (
          <EmptyState
            icon={RiStackLine}
            title={debounced ? 'Hech narsa topilmadi' : "Hali modul yo'q"}
            description="Modullar kurs sahifasida qo'shiladi."
            action={!debounced && <ButtonLink to="/courses">Kurs tanlash</ButtonLink>}
          />
        ) : (
          <div className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <ul className="divide-y divide-slate-100">
              {data.data.map((m) => (
                <li key={m.id}>
                  <Link to={`/courses/${m.course_id}`} className="group flex items-center gap-4 px-4 py-3 hover:bg-slate-50/70 sm:px-5">
                    <Thumb src={m.image?.url} icon={RiStackLine} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-900 group-hover:text-primary-700">{m.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <Badge tone="blue">{courseTitle(m.course_id) ?? 'Kurs'}</Badge>
                        {m.lessons_count != null && <span>{m.lessons_count} ta dars</span>}
                        <span>{formatDate(m.created_at)}</span>
                      </div>
                    </div>
                    <RiArrowRightSLine className="text-slate-300 group-hover:text-primary-500" />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination meta={data.meta} onChange={(p) => setParams({ page: String(p) }, { replace: true })} />
          </div>
        )}
      </Card>
    </>
  );
}
