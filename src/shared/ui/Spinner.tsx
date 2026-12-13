import { RiLoader4Line } from '@remixicon/react';
import { cn } from '@/shared/lib/utils';

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return <RiLoader4Line size={size} className={cn('animate-spin', className)} aria-hidden />;
}

export function PageLoader({ label = 'Yuklanmoqda…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner size={28} className="text-primary-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
