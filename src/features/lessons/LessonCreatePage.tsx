import { RiSaveLine } from '@remixicon/react';
import { useState } from 'react';
import { Controller, type FieldErrors, useForm, type UseFormRegister } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { noop } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/Button';
import { Field, Input, Textarea } from '@/shared/ui/Form';
import { Card, CardHeader, PageHeader } from '@/shared/ui/Misc';
import { PageLoader } from '@/shared/ui/Spinner';
import { useCourse } from '../courses/api';
import { FilesUpload, type UploadedFile } from '../uploads/components';
import { useCreateLesson } from './api';
import { draftToVideo, emptyVideoDraft, type VideoDraft, VideoInput } from './VideoInput';

export interface LessonBasicValues {
  title: string;
  description: string;
  content: string;
}

interface FormValues extends LessonBasicValues {
  images: UploadedFile[];
  files: UploadedFile[];
}

/** Dars nomi, tavsifi va Markdown qo'llanma maydonlari (yaratish va tahrirlashda umumiy) */
export function LessonBasicFields({
  register,
  errors,
}: {
  register: UseFormRegister<LessonBasicValues>;
  errors: FieldErrors<LessonBasicValues>;
}) {
  return (
    <div className="space-y-4">
      <Field label="Dars nomi" required htmlFor="l-title" error={errors.title?.message}>
        <Input
          id="l-title"
          placeholder="Masalan: 1-dars. Samarqand tarixi"
          invalid={!!errors.title}
          {...register('title', { required: 'Dars nomini kiriting', maxLength: { value: 200, message: "Ko'pi bilan 200 ta belgi" } })}
        />
      </Field>
      <Field label="Qisqa tavsif" htmlFor="l-desc" error={errors.description?.message}>
        <Textarea
          id="l-desc"
          rows={2}
          placeholder="Darsda nima haqida gap boradi (ixtiyoriy)"
          {...register('description', { maxLength: { value: 5000, message: "Ko'pi bilan 5000 ta belgi" } })}
        />
      </Field>
      <Field
        label="Dars matni (qo'llanma)"
        htmlFor="l-content"
        hint="Markdown qo'llab-quvvatlanadi: ## Sarlavha, **qalin**, - ro'yxat, [havola](https://…)"
        error={errors.content?.message}
      >
        <Textarea
          id="l-content"
          rows={10}
          className="font-mono text-[13px]"
          placeholder={'## Reja\n- Birinchi mavzu\n- Ikkinchi mavzu'}
          {...register('content', { maxLength: { value: 100000, message: 'Matn juda uzun' } })}
        />
      </Field>
    </div>
  );
}

export function LessonCreatePage() {
  const { courseId = '', moduleId = '' } = useParams();
  const navigate = useNavigate();
  const course = useCourse(courseId);
  const create = useCreateLesson();
  const [video, setVideo] = useState<VideoDraft>({ ...emptyVideoDraft, mode: 'upload' });
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { title: '', description: '', content: '', images: [], files: [] },
  });

  if (course.isPending) return <PageLoader />;
  const module = course.data?.modules.find((m) => m.id === moduleId);
  const backUrl = `/courses/${courseId}`;

  const onSubmit = handleSubmit(async (v) => {
    const result = draftToVideo(video);
    if ('error' in result) {
      toast.error(result.error);
      return;
    }
    await create.mutateAsync({
      module_id: moduleId,
      title: v.title.trim(),
      description: v.description.trim() || null,
      content: v.content.trim() || null,
      video: result.video,
      image_upload_ids: v.images.map((f) => f.upload_id),
      file_upload_ids: v.files.map((f) => f.upload_id),
    });
    toast.success("Dars qo'shildi");
    navigate(backUrl);
  });

  return (
    <form onSubmit={(e) => onSubmit(e).catch(noop)} noValidate>
      <PageHeader
        back={{ to: backUrl, label: course.data?.title ?? 'Kursga qaytish' }}
        title="Yangi dars"
        description={module ? `Modul: ${module.title}` : undefined}
        actions={
          <Button type="submit" icon={RiSaveLine} loading={formState.isSubmitting}>
            Darsni saqlash
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <Card>
            <CardHeader title="Dars ma'lumotlari" />
            <div className="p-5">
              <LessonBasicFields
                register={register as unknown as UseFormRegister<LessonBasicValues>}
                errors={formState.errors}
              />
            </div>
          </Card>
        </div>
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Video" />
            <div className="p-5">
              <VideoInput value={video} onChange={setVideo} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Materiallar" description="Rasmlar va yuklab olinadigan fayllar (ixtiyoriy)" />
            <div className="space-y-5 p-5">
              <Field label="Rasmlar">
                <Controller
                  name="images"
                  control={control}
                  render={({ field }) => <FilesUpload value={field.value} onChange={field.onChange} accept="image/*" hint="JPG, PNG, WEBP" />}
                />
              </Field>
              <Field label="Fayllar">
                <Controller name="files" control={control} render={({ field }) => <FilesUpload value={field.value} onChange={field.onChange} />} />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
