import { RiAddLine, RiCloseLine, RiImageLine, RiMagicLine, RiSaveLine } from '@remixicon/react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import type { Course } from '@/shared/api/types';
import { cn, noop, slugify } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/Button';
import { Field, Input, NumberInput, Textarea } from '@/shared/ui/Form';
import { Card, CardHeader, PageHeader, Switch } from '@/shared/ui/Misc';
import { PageLoader } from '@/shared/ui/Spinner';
import { type CourseBody, useCourse, useSaveCourse } from './api';

interface FormValues {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  cover_url: string;
  price: number;
  learning_outcomes: { value: string }[];
  test_weight: number;
  certificate_min_score: number;
  installment_months: number[];
  is_published: boolean;
}

const INSTALLMENT_OPTIONS = [2, 3, 4, 6, 9, 12, 18, 24];

const toForm = (c?: Course): FormValues => ({
  title: c?.title ?? '',
  slug: c?.slug ?? '',
  subtitle: c?.subtitle ?? '',
  description: c?.description ?? '',
  cover_url: c?.cover_url ?? '',
  price: c?.price ?? 0,
  learning_outcomes: (c?.learning_outcomes ?? []).map((value) => ({ value })),
  test_weight: c?.test_weight ?? 60,
  certificate_min_score: c?.certificate_min_score ?? 70,
  installment_months: c?.installment_months ?? [],
  is_published: c?.is_published ?? false,
});

const orNull = (v: string) => v.trim() || null;

const toBody = (v: FormValues): CourseBody => ({
  title: v.title.trim(),
  slug: orNull(v.slug),
  subtitle: orNull(v.subtitle),
  description: orNull(v.description),
  cover_url: orNull(v.cover_url),
  price: v.price || 0,
  learning_outcomes: v.learning_outcomes.map((o) => o.value.trim()).filter(Boolean),
  test_weight: Number(v.test_weight),
  certificate_min_score: Number(v.certificate_min_score),
  installment_months: v.price ? [...v.installment_months].sort((a, b) => a - b) : [],
  is_published: v.is_published,
});

export function CourseFormPage() {
  const { courseId } = useParams();
  const course = useCourse(courseId);
  if (courseId && course.isPending) return <PageLoader />;
  return <CourseForm key={courseId ?? 'new'} course={course.data} />;
}

function CourseForm({ course }: { course?: Course }) {
  const navigate = useNavigate();
  const save = useSaveCourse(course?.id);
  const isEdit = !!course;
  const { register, control, handleSubmit, setValue, getValues, formState } = useForm<FormValues>({
    defaultValues: toForm(course),
  });
  const outcomes = useFieldArray({ control, name: 'learning_outcomes' });
  const { errors } = formState;
  const coverUrl = useWatch({ control, name: 'cover_url' });
  const price = useWatch({ control, name: 'price' });

  const onSubmit = handleSubmit(async (values) => {
    const saved = await save.mutateAsync(toBody(values));
    toast.success(isEdit ? 'Kurs saqlandi' : 'Kurs yaratildi. Endi modul qo‘shing.');
    navigate(`/courses/${saved?.id ?? course?.id}`, { replace: !isEdit });
  });

  return (
    <form onSubmit={(e) => onSubmit(e).catch(noop)} noValidate>
      <PageHeader
        title={isEdit ? 'Kursni tahrirlash' : 'Yangi kurs'}
        description={isEdit ? course.title : "Asosiy ma'lumotlarni to'ldiring. Modul va darslarni keyingi qadamda qo'shasiz."}
        back={isEdit ? { to: `/courses/${course.id}`, label: 'Kursga qaytish' } : { to: '/courses', label: 'Kurslar' }}
        actions={
          <Button type="submit" icon={RiSaveLine} loading={save.isPending}>
            {isEdit ? 'Saqlash' : 'Kursni yaratish'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Asosiy ma'lumotlar" />
            <div className="space-y-4 p-5">
              <Field label="Kurs nomi" required htmlFor="title" error={errors.title?.message}>
                <Input
                  id="title"
                  placeholder="Masalan: Gid tayyorlash kursi"
                  invalid={!!errors.title}
                  {...register('title', {
                    required: 'Kurs nomini kiriting',
                    maxLength: { value: 200, message: "Ko'pi bilan 200 ta belgi" },
                  })}
                />
              </Field>
              <Field
                label="Qisqa tavsif"
                htmlFor="subtitle"
                hint="Kurs nomi ostida chiqadigan bir qator matn"
                error={errors.subtitle?.message}
              >
                <Input id="subtitle" placeholder="6 oyda professional gid" {...register('subtitle', { maxLength: { value: 300, message: "Ko'pi bilan 300 ta belgi" } })} />
              </Field>
              <Field label="To'liq tavsif" htmlFor="description" error={errors.description?.message}>
                <Textarea id="description" rows={6} placeholder="Kurs kimlar uchun, nimalar o'rgatiladi…" {...register('description', { maxLength: { value: 5000, message: "Ko'pi bilan 5000 ta belgi" } })} />
              </Field>
              <Field
                label="Havola (slug)"
                htmlFor="slug"
                hint="Saytdagi manzil: /courses/gid-tayyorlash. Faqat kichik lotin harflari, raqam va «-»"
                error={errors.slug?.message}
              >
                <div className="flex gap-2">
                  <Input
                    id="slug"
                    placeholder="gid-tayyorlash"
                    invalid={!!errors.slug}
                    {...register('slug', { pattern: { value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: "Faqat a-z, 0-9 va «-» bo'lishi mumkin" } })}
                  />
                  <Button
                    variant="secondary"
                    icon={RiMagicLine}
                    onClick={() => setValue('slug', slugify(getValues('title')), { shouldValidate: true, shouldDirty: true })}
                    title="Nomdan avtomatik yasash"
                  >
                    <span className="hidden sm:inline">Nomdan yasash</span>
                  </Button>
                </div>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Kursda nimalarni o'rganadi?" description="O'quvchiga ko'rsatiladigan natijalar ro'yxati (ko'pi bilan 30 ta)" />
            <div className="space-y-2 p-5">
              {outcomes.fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <span className="w-6 text-right text-sm text-slate-400 tabular-nums">{index + 1}.</span>
                  <Input placeholder="Masalan: Ekskursiya marshrutini tuzish" {...register(`learning_outcomes.${index}.value`)} />
                  <Button variant="ghost" size="icon" icon={RiCloseLine} onClick={() => outcomes.remove(index)} aria-label="O'chirish" />
                </div>
              ))}
              <Button
                variant="secondary"
                size="sm"
                icon={RiAddLine}
                onClick={() => outcomes.append({ value: '' })}
                disabled={outcomes.fields.length >= 30}
                className="mt-1"
              >
                Natija qo'shish
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Holati" />
            <div className="p-5">
              <Controller
                name="is_published"
                control={control}
                render={({ field }) => (
                  <Switch isSelected={field.value} onChange={field.onChange} description="O'chiq bo'lsa, kurs faqat adminlarga ko'rinadi">
                    O'quvchilarga ko'rinsin
                  </Switch>
                )}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Muqova rasmi" />
            <div className="space-y-3 p-5">
              <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400">
                {coverUrl && !errors.cover_url ? <img src={coverUrl} alt="" className="size-full object-cover" /> : <RiImageLine size={32} />}
              </div>
              <Field hint="Rasmning to'g'ridan-to'g'ri havolasini (URL) kiriting" error={errors.cover_url?.message}>
                <Input
                  placeholder="https://…/cover.jpg"
                  invalid={!!errors.cover_url}
                  {...register('cover_url', { pattern: { value: /^https?:\/\/\S+$/i, message: "To'g'ri URL kiriting (https://…)" } })}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Narx va to'lov" />
            <div className="space-y-4 p-5">
              <Field label="Narxi" htmlFor="price" hint="0 — bepul kurs">
                <Controller
                  name="price"
                  control={control}
                  render={({ field }) => <NumberInput id="price" value={field.value} onChange={field.onChange} suffix="so'm" />}
                />
              </Field>
              <Field label="Bo'lib to'lash (oy)" hint={price ? 'Hech biri tanlanmasa — faqat to‘liq to‘lov' : 'Bepul kursda bo‘lib to‘lash kerak emas'}>
                <Controller
                  name="installment_months"
                  control={control}
                  render={({ field }) => (
                    <div className="flex flex-wrap gap-1.5">
                      {INSTALLMENT_OPTIONS.map((m) => {
                        const active = field.value.includes(m);
                        return (
                          <button
                            key={m}
                            type="button"
                            disabled={!price}
                            onClick={() => field.onChange(active ? field.value.filter((x) => x !== m) : [...field.value, m])}
                            className={cn(
                              'h-8 min-w-11 rounded-lg border px-2.5 text-sm font-medium transition-colors disabled:opacity-40',
                              active
                                ? 'border-primary-600 bg-primary-600 text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300',
                            )}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Baholash" />
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label="Testlar ulushi" hint="Yakuniy balda, %" error={errors.test_weight?.message}>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  invalid={!!errors.test_weight}
                  {...register('test_weight', { valueAsNumber: true, required: 'Kiriting', min: { value: 0, message: '0–100' }, max: { value: 100, message: '0–100' } })}
                />
              </Field>
              <Field label="Sertifikat bali" hint="Minimal, 0–100" error={errors.certificate_min_score?.message}>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  invalid={!!errors.certificate_min_score}
                  {...register('certificate_min_score', { valueAsNumber: true, required: 'Kiriting', min: { value: 0, message: '0–100' }, max: { value: 100, message: '0–100' } })}
                />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
