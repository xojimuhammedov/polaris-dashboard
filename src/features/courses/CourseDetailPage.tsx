import {
  RiAddLine,
  RiArrowDownSLine,
  RiAttachment2,
  RiBookOpenLine,
  RiDeleteBinLine,
  RiEditLine,
  RiFileList3Line,
  RiPlayCircleLine,
  RiQuestionAnswerLine,
  RiStackLine,
} from '@remixicon/react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import type { CourseModule, LessonOutline } from '@/shared/api/types';
import { byPosition, cn, formatDuration, noop, formatPrice, formatTotalDuration, positionChanges } from '@/shared/lib/utils';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { confirm } from '@/shared/ui/Confirm';
import { Badge, Card, EmptyState, PageHeader, Thumb } from '@/shared/ui/Misc';
import { SortableList } from '@/shared/ui/SortableList';
import { PageLoader } from '@/shared/ui/Spinner';
import { useDeleteLesson, useReorderLessons } from '../lessons/api';
import { useDeleteModule, useReorderModules } from '../modules/api';
import { ModuleFormModal } from '../modules/ModuleFormModal';
import { useCourse, useDeleteCourse } from './api';

export function CourseDetailPage() {
  const { courseId = '' } = useParams();
  const navigate = useNavigate();
  const { data: course, isPending, isError } = useCourse(courseId);
  const removeCourse = useDeleteCourse();
  const reorder = useReorderModules();
  const [modal, setModal] = useState<{ open: boolean; module?: CourseModule | null }>({ open: false });
  const [optimistic, setOptimistic] = useState<CourseModule[] | null>(null);

  if (isPending) return <PageLoader />;
  if (isError || !course)
    return <EmptyState icon={RiBookOpenLine} title="Kurs topilmadi" action={<ButtonLink to="/courses">Kurslarga qaytish</ButtonLink>} />;

  const modules = optimistic ?? [...course.modules].sort(byPosition);
  const lessonsCount = modules.reduce((n, m) => n + (m.lessons?.length ?? m.lessons_count ?? 0), 0);
  const videoSeconds = modules.reduce((n, m) => n + (m.lessons ?? []).reduce((s, l) => s + (l.video_duration ?? 0), 0), 0);

  const onReorder = (next: CourseModule[]) => {
    setOptimistic(next);
    reorder.mutate(positionChanges(next), {
      onSuccess: () => toast.success('Modullar tartibi saqlandi'),
      onSettled: () => setOptimistic(null),
    });
  };

  const onDeleteCourse = async () => {
    const ok = await confirm({
      title: "Kursni o'chirish",
      description: `"${course.title}" va uning ichidagi barcha modul, dars va progress o'chiriladi. Bu amalni qaytarib bo'lmaydi.`,
      confirmText: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    await removeCourse.mutateAsync(course.id);
    toast.success("Kurs o'chirildi");
    navigate('/courses', { replace: true });
  };

  return (
    <>
      <PageHeader
        back={{ to: '/courses', label: 'Kurslar' }}
        title={course.title}
        description={course.subtitle}
        actions={
          <>
            <Button variant="danger-ghost" icon={RiDeleteBinLine} onClick={() => onDeleteCourse().catch(noop)} loading={removeCourse.isPending}>
              O'chirish
            </Button>
            <ButtonLink to={`/courses/${course.id}/edit`} variant="secondary" icon={RiEditLine}>
              Kursni tahrirlash
            </ButtonLink>
          </>
        }
      />

      {/* Qisqa ma'lumot */}
      <Card className="mb-6 flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <Thumb src={course.cover_url} icon={RiBookOpenLine} className="aspect-video h-auto w-full sm:w-44" />
        <dl className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Holati">{course.is_published ? <Badge tone="green">Chop etilgan</Badge> : <Badge>Qoralama</Badge>}</Stat>
          <Stat label="Narxi">{formatPrice(course.price)}</Stat>
          <Stat label="Tuzilma">
            {modules.length} modul · {lessonsCount} dars
          </Stat>
          <Stat label="Video">{formatTotalDuration(videoSeconds)}</Stat>
        </dl>
      </Card>

      {/* Modullar */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Modullar va darslar</h2>
          {modules.length > 1 && <p className="text-sm text-slate-500">Tartibini o'zgartirish uchun chapdagi tutqichdan sudrang.</p>}
        </div>
        {modules.length > 0 && (
          <Button icon={RiAddLine} onClick={() => setModal({ open: true })}>
            Modul qo'shish
          </Button>
        )}
      </div>

      {modules.length === 0 ? (
        <Card>
          <EmptyState
            icon={RiStackLine}
            title="Hali modul yo'q"
            description="Kursni bo'limlarga (modullarga) ajrating. Har bir modulga darslar qo'shasiz."
            action={
              <Button icon={RiAddLine} onClick={() => setModal({ open: true })}>
                Birinchi modulni qo'shish
              </Button>
            }
          />
        </Card>
      ) : (
        <SortableList
          items={modules}
          onReorder={onReorder}
          disabled={reorder.isPending}
          className="space-y-3"
          renderItem={(module, handle, index) => (
            <ModuleCard courseId={course.id} module={module} index={index} handle={handle} onEdit={() => setModal({ open: true, module })} />
          )}
        />
      )}

      <ModuleFormModal isOpen={modal.open} module={modal.module} courseId={course.id} onClose={() => setModal({ open: false })} />
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  );
}

function ModuleCard({
  courseId,
  module,
  index,
  handle,
  onEdit,
}: { courseId: string; module: CourseModule; index: number; handle: React.ReactNode; onEdit: () => void }) {
  const [open, setOpen] = useState(true);
  const remove = useDeleteModule();
  const reorder = useReorderLessons();
  const [optimistic, setOptimistic] = useState<LessonOutline[] | null>(null);
  const lessons = optimistic ?? [...(module.lessons ?? [])].sort(byPosition);
  const newLessonUrl = `/courses/${courseId}/modules/${module.id}/lessons/new`;

  const onDelete = async () => {
    const ok = await confirm({
      title: "Modulni o'chirish",
      description: `"${module.title}" moduli va uning ${lessons.length} ta darsi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`,
      confirmText: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    await remove.mutateAsync(module.id);
    toast.success("Modul o'chirildi");
  };

  const onReorder = (next: LessonOutline[]) => {
    setOptimistic(next);
    reorder.mutate(positionChanges(next), {
      onSuccess: () => toast.success('Darslar tartibi saqlandi'),
      onSettled: () => setOptimistic(null),
    });
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
        {handle}
        <Thumb src={module.image?.url} icon={RiStackLine} />
        <button type="button" onClick={() => setOpen((v) => !v)} className="min-w-0 flex-1 text-left">
          <div className="text-xs font-medium text-primary-600">{index + 1}-modul</div>
          <div className="truncate font-semibold text-slate-900">{module.title}</div>
          <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
            <span>{lessons.length} ta dars</span>
            {module.files?.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <RiAttachment2 size={13} /> {module.files.length} fayl
              </span>
            )}
            {module.test && (
              <span className="inline-flex items-center gap-1">
                <RiQuestionAnswerLine size={13} /> Yakuniy test
              </span>
            )}
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon-sm" icon={RiEditLine} onClick={onEdit} title="Tahrirlash" aria-label="Modulni tahrirlash" />
          <Button variant="danger-ghost" size="icon-sm" icon={RiDeleteBinLine} onClick={() => onDelete().catch(noop)} loading={remove.isPending} title="O'chirish" aria-label="Modulni o'chirish" />
          <Button
            variant="ghost"
            size="icon-sm"
            icon={RiArrowDownSLine}
            onClick={() => setOpen((v) => !v)}
            className={cn('transition-transform', !open && '-rotate-90')}
            aria-label={open ? "Yig'ish" : 'Ochish'}
          />
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-3 py-3 sm:px-4">
          {lessons.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-5 text-center text-sm text-slate-500">
              Bu modulda hali dars yo'q.
              <ButtonLink to={newLessonUrl} size="sm" icon={RiAddLine}>
                Dars qo'shish
              </ButtonLink>
            </div>
          ) : (
            <>
              <SortableList
                items={lessons}
                onReorder={onReorder}
                disabled={reorder.isPending}
                className="space-y-1.5"
                renderItem={(lesson, lessonHandle, i) => <LessonRow lesson={lesson} index={i} handle={lessonHandle} />}
              />
              <ButtonLink to={newLessonUrl} variant="ghost" size="sm" icon={RiAddLine} className="mt-2 text-primary-600">
                Dars qo'shish
              </ButtonLink>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

function LessonRow({ lesson, index, handle }: { lesson: LessonOutline; index: number; handle: React.ReactNode }) {
  const remove = useDeleteLesson();

  const onDelete = async () => {
    const ok = await confirm({
      title: "Darsni o'chirish",
      description: `"${lesson.title}" darsi video va materiallari bilan o'chiriladi.`,
      confirmText: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    await remove.mutateAsync(lesson.id);
    toast.success("Dars o'chirildi");
  };

  return (
    <div className="group flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-2 py-2">
      {handle}
      <span className="w-6 text-center text-xs font-medium text-slate-400 tabular-nums">{index + 1}</span>
      <Link to={`/lessons/${lesson.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800 hover:text-primary-700">
        {lesson.title}
      </Link>
      <div className="hidden items-center gap-3 text-xs text-slate-500 sm:flex">
        {lesson.has_video ? (
          <span className="inline-flex items-center gap-1" title="Video bor">
            <RiPlayCircleLine size={15} className="text-primary-500" />
            {formatDuration(lesson.video_duration)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-slate-400" title="Video yo'q">
            <RiFileList3Line size={15} /> Matn
          </span>
        )}
        {lesson.has_test && <Badge tone="blue">Test</Badge>}
      </div>
      <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
        <ButtonLink to={`/lessons/${lesson.id}`} variant="ghost" size="icon-sm" icon={RiEditLine} title="Tahrirlash" aria-label="Darsni tahrirlash" />
        <Button variant="danger-ghost" size="icon-sm" icon={RiDeleteBinLine} onClick={() => onDelete().catch(noop)} loading={remove.isPending} title="O'chirish" aria-label="Darsni o'chirish" />
      </div>
    </div>
  );
}
