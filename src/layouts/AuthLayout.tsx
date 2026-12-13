import { RiCompass3Line } from '@remixicon/react';
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary-700 lg:block">
        <div className="absolute -left-24 -top-24 size-96 rounded-full bg-primary-500/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 size-[28rem] rounded-full bg-indigo-400/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Logo light />
          <div className="max-w-md">
            <h2 className="text-3xl font-semibold leading-tight">Kurslar, modullar va darslarni bitta joydan boshqaring</h2>
            <p className="mt-4 text-primary-100">
              Polaris boshqaruv paneli: kontent qo'shing, tartibini o'zgartiring va o'quvchilarga chop eting.
            </p>
          </div>
          <p className="text-sm text-primary-200">© {new Date().getFullYear()} Polaris Guide</p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function Logo({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={`flex size-9 items-center justify-center rounded-xl ${light ? 'bg-white/15' : 'bg-primary-600'} text-white`}>
        <RiCompass3Line size={20} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`font-semibold ${light ? 'text-white' : 'text-slate-900'}`}>Polaris</div>
          <div className={`text-xs ${light ? 'text-primary-200' : 'text-slate-500'}`}>Admin panel</div>
        </div>
      )}
    </div>
  );
}
