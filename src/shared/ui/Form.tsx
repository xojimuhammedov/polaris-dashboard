import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { IMaskInput } from 'react-imask';
import { cn } from '@/shared/lib/utils';

export const inputClass =
  'block w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition-colors focus:border-primary-500 focus:outline-none focus:ring-3 focus:ring-primary-100 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-400 aria-invalid:focus:ring-red-100';

interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, required, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; ref?: React.Ref<HTMLInputElement> };

export function Input({ className, invalid, ...props }: InputProps) {
  return <input aria-invalid={invalid || undefined} className={cn(inputClass, 'h-10', className)} {...props} />;
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
  ref?: React.Ref<HTMLTextAreaElement>;
};

export function Textarea({ className, invalid, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea rows={rows} aria-invalid={invalid || undefined} className={cn(inputClass, 'py-2.5 leading-relaxed', className)} {...props} />
  );
}

interface MaskedProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}

/** +998 90 123-45-67 ko'rinishidagi telefon maydoni. Qiymat: "+998901234567" */
export function PhoneInput({ value, onChange, invalid, ...props }: MaskedProps) {
  return (
    <IMaskInput
      mask="+{998} 00 000-00-00"
      lazy={false}
      placeholderChar="_"
      unmask
      value={value.replace(/^\+/, '')}
      onAccept={(v: string) => onChange(v ? `+${v}` : '')}
      inputMode="tel"
      aria-invalid={invalid || undefined}
      className={cn(inputClass, 'h-10 tabular-nums')}
      {...props}
    />
  );
}

interface NumberInputProps {
  id?: string;
  value: number | null | undefined;
  onChange: (value: number) => void;
  onBlur?: () => void;
  invalid?: boolean;
  placeholder?: string;
  suffix?: string;
  max?: number;
}

/** 1 500 000 ko'rinishidagi son maydoni */
export function NumberInput({ value, onChange, invalid, suffix, max, ...props }: NumberInputProps) {
  return (
    <div className="relative">
      <IMaskInput
        mask={Number}
        thousandsSeparator=" "
        scale={0}
        min={0}
        max={max}
        unmask
        value={value == null ? '' : String(value)}
        onAccept={(v: string) => onChange(v === '' ? 0 : Number(v))}
        inputMode="numeric"
        aria-invalid={invalid || undefined}
        className={cn(inputClass, 'h-10 tabular-nums', suffix && 'pr-14')}
        {...props}
      />
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">{suffix}</span>
      )}
    </div>
  );
}
