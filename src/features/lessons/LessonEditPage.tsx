import {
  RiDeleteBinLine,
  RiExternalLinkLine,
  RiFileTextLine,
  RiImageLine,
  RiPlayCircleLine,
  RiQuestionAnswerLine,
  RiRefreshLine,
  RiSaveLine,
  RiUploadCloud2Line,
  RiVideoLine,
} from '@remixicon/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/errors';
import type { HlsStatus, LessonDetail, LessonMaterial, MaterialType } from '@/shared/api/types';
import { byPosition, formatBytes, formatDuration, isImage, noop } from '@/shared/lib/utils';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { confirm } from '@/shared/ui/Confirm';
import { Input } from '@/shared/ui/Form';
import { Badge, Card, CardHeader, EmptyState, PageHeader } from '@/shared/ui/Misc';
import { SortableList } from '@/shared/ui/SortableList';
import { PageLoader, Spinner } from '@/shared/ui/Spinner';
import { useModule } from '../modules/api';
import { uploadFiles } from '../uploads/api';
import { Dropzone } from '../uploads/components';
import {
  useDeleteLesson,
  useDeleteMaterial,
  useLesson,
  useReorderMaterials,
  useRestartHls,
  useUpdateLesson,
  useUpdateMaterial,
} from './api';
import { type LessonBasicValues, LessonBasicFields } from './LessonCreatePage';
import { draftToVideo, emptyVideoDraft, type VideoDraft, VideoInput } from './VideoInput';

export function LessonEditPage() {
  const { lessonId = '' } = useParams();
  const lesson = useLesson(lessonId);
  const module = useModule(lesson.data?.module_id);

  if (lesson.isPending) return <PageLoader />;
  if (!lesson.data)
    return <EmptyState icon={RiFileTextLine} title="Dars topilmadi" action={<ButtonLink to="/courses">Kurslarga qaytish</ButtonLink>} />;

  const courseUrl = module.data ? `/courses/${module.data.course_id}` : '/courses';
  return <LessonEditor key={lesson.data.id} lesson={lesson.data} courseUrl={courseUrl} moduleTitle={module.data?.title} />;
}

function LessonEditor({ lesson, courseUrl, moduleTitle }: { lesson: LessonDetail; courseUrl: string; moduleTitle?: string }) {
  const navigate = useNavigate();
  const update = useUpdateLesson(lesson.id);
  const remove = useDeleteLesson();
  const { register, handleSubmit, formState, reset } = useForm<LessonBasicValues>({
    defaultValues: { title: lesson.title, description: lesson.description ?? '', content: lesson.content ?? '' },
  });

  const onSave = handleSubmit(async (v) => {
    // Faqat matnli maydonlar yuboriladi — video va materiallarga tegilmaydi
    const saved = await update.mutateAsync({
      title: v.title.trim(),
      description: v.description.trim() || null,
      content: v.content.trim() || null,
    });
    reset({ title: saved?.title ?? v.title, description: saved?.description ?? v.description, content: saved?.content ?? v.content });
    toast.success('Dars saqlandi');
  });

  const onDelete = async () => {
    const ok = await confirm({
      title: "Darsni o'chirish",
      description: `"${lesson.title}" darsi video va materiallari bilan o'chiriladi. Bu amalni qaytarib bo'lmaydi.`,
      confirmText: "Ha, o'chirish",
      danger: true,
    });
    if (!ok) return;
    await remove.mutateAsync(lesson.id);
    toast.success("Dars o'chirildi");
    navigate(courseUrl, { replace: true });
  };

  return (
    <>
      <PageHeader
        back={{ to: courseUrl, label: 'Kurs tuzilmasiga qaytish' }}
        title={lesson.title}
        description={moduleTitle ? `Modul: ${moduleTitle}` : undefined}
        actions={
          <Button variant="danger-ghost" icon={RiDeleteBinLine} onClick={() => onDelete().catch(noop)} loading={remove.isPending}>
            Darsni o'chirish
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <form onSubmit={(e) => onSave(e).catch(noop)} noValidate>
            <Card>
              <CardHeader
                title="Dars ma'lumotlari"
                actions={
                  <Button type="submit" size="sm" icon={RiSaveLine} loading={formState.isSubmitting} disabled={!formState.isDirty}>
                    Saqlash
                  </Button>
                }
              />
              <div className="p-5">
                <LessonBasicFields register={register} errors={formState.errors} />
              </div>
            </Card>
          </form>
          {lesson.test && (
            <Card className="flex items-center gap-4 p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <RiQuestionAnswerLine size={20} />
              </div>
              <div className="text-sm">
                <div className="font-medium text-slate-900">{lesson.test.title}</div>
                <div className="text-slate-500">
                  {lesson.test.question_count} ta savol · o'tish bali {lesson.test.pass_score}% · {lesson.test.max_attempts} ta urinish
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6 xl:col-span-2">
          <VideoSection lesson={lesson} />
          <MaterialsSection lesson={lesson} />
        </div>
      </div>
    </>
  );
}

const HLS_BADGE: Record<HlsStatus, { tone: 'gray' | 'green' | 'yellow' | 'red' | 'blue'; label: string }> = {
  NONE: { tone: 'gray', label: 'Tashqi havola' },
  PENDING: { tone: 'yellow', label: 'Navbatda' },
  PROCESSING: { tone: 'blue', label: 'Tayyorlanmoqda' },
  READY: { tone: 'green', label: 'Tayyor' },
  FAILED: { tone: 'red', label: 'Xatolik' },
};

function VideoSection({ lesson }: { lesson: LessonDetail }) {
  const video = lesson.video;
  const update = useUpdateLesson(lesson.id);
  const restartHls = useRestartHls(lesson.id);
  const [editing, setEditing] = useState(!video);
  const [draft, setDraft] = useState<VideoDraft>({ ...emptyVideoDraft, mode: 'upload' });

  const onSave = async () => {
    const result = draftToVideo(draft);
    if ('error' in result) return toast.error(result.error);
    await update.mutateAsync({ video: result.video });
    toast.success(video ? 'Video almashtirildi' : "Video qo'shildi");
    setEditing(false);
    setDraft({ ...emptyVideoDraft, mode: 'upload' });
  };

  const onRemove = async () => {
    const ok = await confirm({ title: "Videoni o'chirish", description: "Darsdan video olib tashlanadi.", confirmText: "O'chirish", danger: true });
    if (!ok) return;
    await update.mutateAsync({ video: null });
    toast.success("Video o'chirildi");
    setEditing(true);
  };

  const hls = video ? HLS_BADGE[video.hls_status] : null;

  return (
    <Card>
      <CardHeader title="Video" actions={video && hls && <Badge tone={hls.tone}>{hls.label}</Badge>} />
      <div className="space-y-4 p-5">
        {video && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <RiPlayCircleLine size={22} />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate font-medium text-slate-800">{video.file_name ?? video.url}</div>
              <div className="text-xs text-slate-500">
                {formatDuration(video.duration)}
                {video.size ? ` · ${formatBytes(video.size)}` : ''}
              </div>
            </div>
            {video.url && (
              <a href={video.url} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" title="Ochish">
                <RiExternalLinkLine size={18} />
              </a>
            )}
          </div>
        )}

        {video?.hls_status === 'FAILED' && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Videoni qayta ishlashda xatolik bo'ldi.
            <Button
              size="sm"
              variant="secondary"
              icon={RiRefreshLine}
              loading={restartHls.isPending}
              onClick={() => restartHls.mutateAsync().then(() => toast.success('Qayta ishlash boshlandi')).catch(noop)}
            >
              Qayta urinish
            </Button>
          </div>
        )}
        {(video?.hls_status === 'PENDING' || video?.hls_status === 'PROCESSING') && (
          <p className="text-xs text-slate-500">Video o'quvchilar uchun tayyorlanmoqda. Bu bir necha daqiqa olishi mumkin.</p>
        )}

        {editing ? (
          <>
            <VideoInput value={draft} onChange={setDraft} hideNone />
            <div className="flex justify-end gap-2">
              {video && (
                <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
                  Bekor qilish
                </Button>
              )}
              <Button size="sm" icon={RiSaveLine} loading={update.isPending} onClick={() => onSave().catch(noop)}>
                {video ? 'Videoni almashtirish' : "Videoni qo'shish"}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon={RiVideoLine} onClick={() => setEditing(true)}>
              Almashtirish
            </Button>
            <Button variant="danger-ghost" size="sm" icon={RiDeleteBinLine} loading={update.isPending} onClick={() => onRemove().catch(noop)}>
              O'chirish
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function MaterialsSection({ lesson }: { lesson: LessonDetail }) {
  const update = useUpdateLesson(lesson.id);
  const reorder = useReorderMaterials(lesson.id);
  const [optimistic, setOptimistic] = useState<LessonMaterial[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const materials = optimistic ?? [...lesson.materials].sort(byPosition);

  const onReorder = (next: LessonMaterial[]) => {
    setOptimistic(next);
    reorder.mutate(
      next.map((m) => m.id),
      { onSettled: () => setOptimistic(null), onSuccess: () => toast.success('Tartib saqlandi') },
    );
  };

  /**
   * Yangi fayllarni qo'shish. API'da ro'yxat yuborilsa joriylari to'liq almashadi,
   * shuning uchun mavjud upload_id'lar ham qo'shib yuboriladi.
   */
  const onAdd = async (files: File[]) => {
    setProgress(0);
    let uploads: Awaited<ReturnType<typeof uploadFiles>>;
    try {
      uploads = await uploadFiles(files, setProgress);
    } catch (e) {
      setProgress(null);
      return toast.error(getErrorMessage(e, "Faylni yuklab bo'lmadi"));
    }
    const newImages = uploads.filter((u) => isImage(u.mime_type)).map((u) => u.id);
    const newFiles = uploads.filter((u) => !isImage(u.mime_type)).map((u) => u.id);
    const current = (type: MaterialType) => materials.filter((m) => m.type === type).map((m) => m.upload_id);
    try {
      await update.mutateAsync({
        ...(newImages.length ? { image_upload_ids: [...current('IMAGE'), ...newImages] } : {}),
        ...(newFiles.length ? { file_upload_ids: [...current('FILE'), ...newFiles] } : {}),
      });
      toast.success(`${uploads.length} ta material qo'shildi`);
    } catch {
      // xato umumiy toast orqali ko'rsatiladi
    } finally {
      setProgress(null);
    }
  };

  return (
    <Card>
      <CardHeader title="Materiallar" description="Rasmlar va yuklab olinadigan fayllar" />
      <div className="space-y-3 p-5">
        {materials.length > 0 && (
          <SortableList
            items={materials}
            onReorder={onReorder}
            disabled={reorder.isPending}
            className="space-y-1.5"
            renderItem={(m, handle) => <MaterialRow material={m} lessonId={lesson.id} handle={handle} />}
          />
        )}
        <Dropzone multiple onFiles={onAdd} disabled={progress !== null} className="flex-row gap-3 px-4 py-4">
          {progress !== null ? (
            <>
              <Spinner className="text-primary-600" />
              <span className="text-sm text-slate-600">Yuklanmoqda… {progress}%</span>
            </>
          ) : (
            <>
              <RiUploadCloud2Line size={22} className="text-slate-400" />
              <span className="text-left text-sm">
                <span className="font-medium text-primary-600">Material qo'shish</span>
                <span className="block text-xs text-slate-500">Rasm, PDF, DOCX va boshqa fayllar</span>
              </span>
            </>
          )}
        </Dropzone>
      </div>
    </Card>
  );
}

function MaterialRow({ material, lessonId, handle }: { material: LessonMaterial; lessonId: string; handle: React.ReactNode }) {
  const update = useUpdateMaterial(lessonId);
  const remove = useDeleteMaterial(lessonId);
  const [title, setTitle] = useState(material.title ?? '');
  const Icon = material.type === 'IMAGE' ? RiImageLine : RiFileTextLine;

  const saveTitle = () => {
    const next = title.trim() || null;
    if (next === (material.title ?? null)) return;
    update.mutate({ id: material.id, body: { title: next } }, { onSuccess: () => toast.success('Nomi saqlandi') });
  };

  const onDelete = async () => {
    const ok = await confirm({ title: "Materialni o'chirish", description: `"${material.title || material.file_name}" o'chiriladi.`, confirmText: "O'chirish", danger: true });
    if (ok) remove.mutate(material.id, { onSuccess: () => toast.success("Material o'chirildi") });
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-2">
      {handle}
      {material.type === 'IMAGE' && material.url ? (
        <img src={material.url} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon size={18} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
          placeholder={material.file_name}
          className="h-8 border-transparent px-2 shadow-none hover:border-slate-200"
          title="Nomini o'zgartirish uchun bosing"
        />
        <div className="truncate px-2 text-xs text-slate-500">
          {material.file_name} · {formatBytes(material.size)}
        </div>
      </div>
      <select
        value={material.type}
        onChange={(e) => update.mutate({ id: material.id, body: { type: e.target.value as MaterialType } })}
        className="h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-xs text-slate-600"
        title="Material turi"
      >
        <option value="IMAGE">Rasm</option>
        <option value="FILE">Fayl</option>
      </select>
      <a href={material.url} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" title="Ochish">
        <RiExternalLinkLine size={16} />
      </a>
      <Button variant="danger-ghost" size="icon-sm" icon={RiDeleteBinLine} loading={remove.isPending} onClick={onDelete} aria-label="O'chirish" />
    </div>
  );
}
