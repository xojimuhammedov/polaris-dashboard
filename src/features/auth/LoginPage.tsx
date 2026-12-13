import { RiEyeLine, RiEyeOffLine, RiLoginBoxLine } from '@remixicon/react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage, getErrorStatus } from '@/shared/api/errors';
import { Button } from '@/shared/ui/Button';
import { Field, Input, PhoneInput } from '@/shared/ui/Form';
import { useLogin } from './api';
import { isAdminRole, useAuthStore } from './store';

interface FormValues {
  phone: string;
  password: string;
}

export const PHONE_RULES = {
  required: 'Telefon raqamni kiriting',
  pattern: { value: /^\+998\d{9}$/, message: "Raqam to'liq emas" },
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { control, register, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { phone: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const { user, tokens } = await login.mutateAsync(values);
      if (!isAdminRole(user.role)) {
        setError('Bu panelga faqat administratorlar kira oladi.');
        return;
      }
      useAuthStore.getState().setSession(user, tokens);
      toast.success(`Xush kelibsiz, ${user.full_name}!`);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } catch (e) {
      const status = getErrorStatus(e);
      setError(
        status === 401
          ? "Telefon raqam yoki parol noto'g'ri."
          : status === 403
            ? 'Hisobingiz bloklangan. Bosh administratorga murojaat qiling.'
            : getErrorMessage(e),
      );
    }
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Tizimga kirish</h1>
      <p className="mt-1.5 text-sm text-slate-500">Administrator telefon raqami va parolingizni kiriting.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <Field label="Telefon raqam" htmlFor="phone" error={formState.errors.phone?.message}>
          <Controller
            name="phone"
            control={control}
            rules={PHONE_RULES}
            render={({ field, fieldState }) => (
              <PhoneInput id="phone" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={fieldState.invalid} autoFocus />
            )}
          />
        </Field>

        <Field
          label={
            <span className="flex w-full items-center justify-between">
              Parol
              <Link to="/forgot-password" className="text-xs font-normal text-primary-600 hover:underline">
                Parolni unutdingizmi?
              </Link>
            </span>
          }
          htmlFor="password"
          error={formState.errors.password?.message}
        >
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              invalid={!!formState.errors.password}
              className="pr-10"
              {...register('password', { required: 'Parolni kiriting' })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            >
              {showPassword ? <RiEyeOffLine size={18} /> : <RiEyeLine size={18} />}
            </button>
          </div>
        </Field>

        {error && <div className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-100">{error}</div>}

        <Button type="submit" size="lg" className="w-full" loading={login.isPending} icon={RiLoginBoxLine}>
          Kirish
        </Button>
      </form>
    </div>
  );
}
