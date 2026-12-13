import { RiArrowLeftLine, RiArrowLeftSLine, RiArrowRightSLine, type RemixiconComponentType } from '@remixicon/react';
import type { ReactNode } from 'react';
import { Switch as AriaSwitch } from 'react-aria-components';
import { Link } from 'react-router-dom';
import type { PaginationMeta } from '@/shared/api/types';
import { cn } from '@/shared/lib/utils';
import { Button } from './Button';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-xs', className)}>{children}</div>;
}

export function CardHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  gray: 'bg-slate-100 text-slate-600 ring-slate-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  yellow: 'bg-amber-50 text-amber-700 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-primary-50 text-primary-700 ring-primary-200',
};

export function Badge({ tone = 'gray', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone], className)}>
      {children}
    </span>
  );
}

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
}

export function PageHeader({ title, description, actions, back }: PageHeaderProps) {
  return (
    <div className="mb-6">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600">
          <RiArrowLeftLine size={16} /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: RemixiconComponentType;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
        <Icon size={28} />
      </div>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Switch({
  isSelected,
  onChange,
  children,
  description,
}: {
  isSelected: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
  description?: ReactNode;
}) {
  return (
    <AriaSwitch isSelected={isSelected} onChange={onChange} className="group flex cursor-pointer items-start gap-3">
      <div className="mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full bg-slate-200 p-0.5 transition-colors group-data-[selected]:bg-primary-600 group-data-[focus-visible]:ring-3 group-data-[focus-visible]:ring-primary-200">
        <span className="size-5 rounded-full bg-white shadow transition-transform group-data-[selected]:translate-x-5" />
      </div>
      <div>
        <div className="text-sm font-medium text-slate-800">{children}</div>
        {description && <div className="text-xs text-slate-500">{description}</div>}
      </div>
    </AriaSwitch>
  );
}

export function Pagination({ meta, onChange }: { meta?: PaginationMeta; onChange: (page: number) => void }) {
  if (!meta || meta.total_pages <= 1) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
      <span>
        {from}–{to} / {meta.total} ta
      </span>
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="icon-sm" icon={RiArrowLeftSLine} disabled={!meta.has_prev} onClick={() => onChange(meta.page - 1)} aria-label="Oldingi" />
        <span className="px-2 tabular-nums">
          {meta.page} / {meta.total_pages}
        </span>
        <Button variant="secondary" size="icon-sm" icon={RiArrowRightSLine} disabled={!meta.has_next} onClick={() => onChange(meta.page + 1)} aria-label="Keyingi" />
      </div>
    </div>
  );
}

/** Kichik kvadrat rasm yoki ikonka */
export function Thumb({ src, icon: Icon, className }: { src?: string | null; icon: RemixiconComponentType; className?: string }) {
  return (
    <div className={cn('flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400', className)}>
      {src ? <img src={src} alt="" className="size-full object-cover" loading="lazy" /> : <Icon size={22} />}
    </div>
  );
}
