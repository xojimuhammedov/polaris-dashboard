import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { CourseModule } from '@/shared/api/types';
import { noop } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/Button';
import { Field, Input, Textarea } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { FilesUpload, ImageUpload, type UploadedFile } from '../uploads/components';
import { type ModuleUpdateBody, useCreateModule, useUpdateModule } from './api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  /** Berilsa — tahrirlash rejimi */
  module?: CourseModule | null;
}

interface FormValues {
  title: string;
  description: string;
  image: UploadedFile | null;
  files: UploadedFile[];
}

export function ModuleFormModal({ isOpen, onClose, courseId, module }: Props) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={module ? 'Modulni tahrirlash' : 'Yangi modul'}
      description={module ? module.title : 'Modul — kurs ichidagi bo‘lim. Unga keyin darslar qo‘shasiz.'}
    >
      {/* key: har ochilganda forma toza holatda boshlanadi */}
      {isOpen && <ModuleForm key={module?.id ?? 'new'} courseId={courseId} module={module} onDone={onClose} />}
    </Modal>
  );
}

function ModuleForm({ courseId, module, onDone }: { courseId: string; module?: CourseModule | null; onDone: () => void }) {
  const create = useCreateModule();
  const update = useUpdateModule();
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: {
      title: module?.title ?? '',
      description: module?.description ?? '',
      image: module?.image ?? null,
      files: module?.files ?? [],
    },
  });
  const { errors, dirtyFields, isSubmitting } = formState;

  const onSubmit = handleSubmit(async (v) => {
    const description = v.description.trim() || null;
    if (!module) {
      await create.mutateAsync({
        course_id: courseId,
        title: v.title.trim(),
        description,
        image_upload_id: v.image?.upload_id as string,
        file_upload_ids: v.files.map((f) => f.upload_id),
      });
      toast.success("Modul qo'shildi");
    } else {
      // Faqat o'zgargan maydonlar: file_upload_ids yuborilsa joriy fayllar to'liq almashadi
      const body: ModuleUpdateBody = { title: v.title.trim(), description };
      if (dirtyFields.image && v.image) body.image_upload_id = v.image.upload_id;
      if (dirtyFields.files) body.file_upload_ids = v.files.map((f) => f.upload_id);
      await update.mutateAsync({ id: module.id, body });
      toast.success('Modul saqlandi');
    }
    onDone();
  });

  return (
    <form onSubmit={(e) => onSubmit(e).catch(noop)} className="space-y-4" noValidate>
      <Field label="Modul nomi" required htmlFor="m-title" error={errors.title?.message}>
        <Input
          id="m-title"
          placeholder="Masalan: 1-modul. Kirish"
          autoFocus
          invalid={!!errors.title}
          {...register('title', { required: 'Modul nomini kiriting', maxLength: { value: 200, message: "Ko'pi bilan 200 ta belgi" } })}
        />
      </Field>
      <Field label="Tavsif" htmlFor="m-desc">
        <Textarea id="m-desc" rows={3} placeholder="Bu modulda nimalar o'tiladi (ixtiyoriy)" {...register('description')} />
      </Field>
      <Field label="Modul rasmi" required error={errors.image?.message}>
        <Controller
          name="image"
          control={control}
          rules={{ validate: (v) => !!v || 'Modul uchun rasm majburiy' }}
          render={({ field, fieldState }) => <ImageUpload value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />}
        />
      </Field>
      <Field label="Qo'shimcha fayllar" hint="Ixtiyoriy: qo'llanma, taqdimot va h.k.">
        <Controller name="files" control={control} render={({ field }) => <FilesUpload value={field.value} onChange={field.onChange} />} />
      </Field>

      <div className="-mx-6 -mb-5 flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          Bekor qilish
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {module ? 'Saqlash' : "Modul qo'shish"}
        </Button>
      </div>
    </form>
  );
}
