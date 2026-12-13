import { RiArrowLeftLine, RiShieldKeyholeLine } from '@remixicon/react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/errors';
import { Button } from '@/shared/ui/Button';
import { Field, Input, PhoneInput } from '@/shared/ui/Form';
import { authApi, type ForgotResponse } from './api';
import { PHONE_RULES } from './LoginPage';

interface ResetValues {
  code: string;
  new_password: string;
  confirm: string;
}

/** Parolni tiklash: 1) telefon -> SMS kod, 2) kod + yangi parol */
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState<ForgotResponse | null>(null);
  const [sending, setSending] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const phoneForm = useForm<{ phone: string }>({ defaultValues: { phone: '' } });
  const resetForm = useForm<ResetValues>({ defaultValues: { code: '', new_password: '', confirm: '' } });

  const sendCode = async (value: string) => {
    setSending(true);
    try {
      const res = await authApi.forgot(value);
      setPhone(value);
      setSent(res);
      setResendIn(res.resend_in ?? 60);
      toast.success('Tasdiqlash kodi SMS orqali yuborildi');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const onReset = resetForm.handleSubmit(async ({ code, new_password }) => {
    try {
      await authApi.reset({ phone, code, new_password });
      toast.success('Parol yangilandi. Endi yangi parol bilan kiring.');
      navigate('/login', { replace: true });
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  });

  return (
    <div>
      <Link to="/login" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600">
        <RiArrowLeftLine size={16} /> Kirish sahifasiga
      </Link>
      <h1 className="text-2xl font-semibold text-slate-900">Parolni tiklash</h1>

      {!sent ? (
        <>
          <p className="mt-1.5 text-sm text-slate-500">Telefon raqamingizni kiriting, biz SMS kod yuboramiz.</p>
          <form onSubmit={phoneForm.handleSubmit(({ phone }) => sendCode(phone))} className="mt-8 space-y-4" noValidate>
            <Field label="Telefon raqam" htmlFor="phone" error={phoneForm.formState.errors.phone?.message}>
              <Controller
                name="phone"
                control={phoneForm.control}
                rules={PHONE_RULES}
                render={({ field, fieldState }) => (
                  <PhoneInput id="phone" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={fieldState.invalid} autoFocus />
                )}
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={sending}>
              Kod yuborish
            </Button>
          </form>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-slate-500">
            <b className="text-slate-700">{phone}</b> raqamiga yuborilgan kodni va yangi parolni kiriting.
          </p>
          {sent.debug_code && (
            <div className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
              Test muhiti kodi: <b className="tabular-nums">{sent.debug_code}</b>
            </div>
          )}
          <form onSubmit={onReset} className="mt-6 space-y-4" noValidate>
            <Field label="SMS kod" htmlFor="code" error={resetForm.formState.errors.code?.message}>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                className="tracking-[0.4em] tabular-nums"
                invalid={!!resetForm.formState.errors.code}
                autoFocus
                {...resetForm.register('code', { required: 'Kodni kiriting', pattern: { value: /^\d{4,8}$/, message: 'Kod faqat raqamlardan iborat' } })}
              />
            </Field>
            <Field label="Yangi parol" htmlFor="new_password" hint="Kamida 8 ta belgi" error={resetForm.formState.errors.new_password?.message}>
              <Input
                id="new_password"
                type="password"
                autoComplete="new-password"
                invalid={!!resetForm.formState.errors.new_password}
                {...resetForm.register('new_password', {
                  required: 'Yangi parolni kiriting',
                  minLength: { value: 8, message: 'Kamida 8 ta belgi' },
                  maxLength: { value: 128, message: "Ko'pi bilan 128 ta belgi" },
                })}
              />
            </Field>
            <Field label="Parolni takrorlang" htmlFor="confirm" error={resetForm.formState.errors.confirm?.message}>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                invalid={!!resetForm.formState.errors.confirm}
                {...resetForm.register('confirm', {
                  validate: (v, all) => v === all.new_password || 'Parollar mos emas',
                })}
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={resetForm.formState.isSubmitting} icon={RiShieldKeyholeLine}>
              Parolni yangilash
            </Button>
            <div className="text-center text-sm text-slate-500">
              {resendIn > 0 ? (
                <>Kodni qayta yuborish: {resendIn} s</>
              ) : (
                <button type="button" className="font-medium text-primary-600 hover:underline" onClick={() => sendCode(phone)} disabled={sending}>
                  Kodni qayta yuborish
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </div>
  );
}
