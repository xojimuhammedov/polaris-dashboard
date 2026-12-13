import {
  RiBookOpenLine,
  RiCloseLine,
  RiDashboardLine,
  RiLogoutBoxRLine,
  RiMenuLine,
  RiStackLine,
  type RemixiconComponentType,
} from '@remixicon/react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLogout } from '@/features/auth/api';
import { ROLE_LABELS, useAuthStore } from '@/features/auth/store';
import { cn } from '@/shared/lib/utils';
import { confirm } from '@/shared/ui/Confirm';
import { Logo } from './AuthLayout';

const NAV: { to: string; label: string; icon: RemixiconComponentType; end?: boolean }[] = [
  { to: '/', label: 'Bosh sahifa', icon: RiDashboardLine, end: true },
  { to: '/courses', label: 'Kurslar', icon: RiBookOpenLine },
  { to: '/modules', label: 'Modullar', icon: RiStackLine },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [lastPath, setLastPath] = useState(location.pathname);
  // Sahifa almashganda mobil menyuni yopamiz
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  return (
    <div className="min-h-full">
      {/* Mobil overlay */}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo />
          <button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Menyuni yopish">
            <RiCloseLine size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-slate-400">Kontent</p>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                )
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <UserBox />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" onClick={() => setOpen(true)} aria-label="Menyuni ochish">
            <RiMenuLine size={22} />
          </button>
          <Logo />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function UserBox() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();

  const onLogout = async () => {
    if (!(await confirm({ title: 'Tizimdan chiqish', description: 'Haqiqatan ham chiqmoqchimisiz?', confirmText: 'Chiqish' }))) return;
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  if (!user) return null;
  const initials = user.full_name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="flex items-center gap-3 border-t border-slate-100 p-4">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-800">{user.full_name}</div>
        <div className="truncate text-xs text-slate-500">{ROLE_LABELS[user.role]}</div>
      </div>
      <button
        onClick={onLogout}
        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
        title="Chiqish"
        aria-label="Chiqish"
      >
        <RiLogoutBoxRLine size={18} />
      </button>
    </div>
  );
}
