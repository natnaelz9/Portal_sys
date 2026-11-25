'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  FileStack,
  Globe2,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  ShoppingBag,
  Truck,
  Users,
  Warehouse,
  BarChart3,
  Sprout,
  Briefcase,
  UserRound,
  Shield,
} from 'lucide-react';
import { getUser, logout } from '@/lib/api';
import { canAccessPath, navForRole, ROLE_HOME, ROLE_LABELS, normalizeRole } from '@/lib/roles';

const icons: Record<string, typeof LayoutDashboard> = {
  '/workspace': Briefcase,
  '/dashboard': LayoutDashboard,
  '/suppliers': Sprout,
  '/purchases': ShoppingBag,
  '/inventory': Warehouse,
  '/quality': ClipboardCheck,
  '/buyers': Globe2,
  '/export-orders': Truck,
  '/documents': FileStack,
  '/finance': Landmark,
  '/employees': Users,
  '/reports': BarChart3,
  '/profile': UserRound,
  '/users': Shield,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ fullName: string; role: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = useMemo(() => navForRole(user?.role), [user?.role]);
  const allowed = Boolean(user && canAccessPath(user.role, pathname));

  useEffect(() => {
    const u = getUser();
    if (!u) {
      window.location.href = '/login';
      return;
    }
    setUser(u);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!user) return;
    if (!canAccessPath(user.role, pathname)) {
      router.replace(ROLE_HOME);
    }
  }, [user, pathname, router]);

  if (!ready) {
    return <div className="min-h-screen bg-cream p-6 text-roast-600">Loading portal…</div>;
  }

  return (
    <div className="min-h-screen bg-cream">
      <aside className="fixed inset-y-0 left-0 hidden w-72 overflow-y-auto bg-roast-900 text-cream lg:block">
        <div className="border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <img src="/temerachi-logo.png" alt="" className="h-14 w-auto rounded-xl bg-cream px-1.5 py-1" />
            <div>
              <p className="font-display text-lg leading-tight">Temerachi</p>
              <p className="text-xs text-gold-400">Coffee Export Portal</p>
            </div>
          </div>
        </div>
        <nav className="space-y-1 p-4">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== '/workspace' && pathname.startsWith(item.href));
            const Icon = icons[item.href] || Briefcase;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  active ? 'bg-white/10 text-gold-400' : 'text-cream/80 hover:bg-white/5'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 bg-roast-950/50 lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-roast-900 p-4 text-cream" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center gap-3 px-2">
              <img src="/temerachi-logo.png" alt="" className="h-12 w-auto rounded-xl bg-cream px-1.5 py-1" />
              <p className="font-display text-lg">Temerachi</p>
            </div>
            {nav.map((item) => {
              const Icon = icons[item.href] || Briefcase;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/90 hover:bg-white/10"
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </aside>
        </div>
      ) : null}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-roast-700/10 bg-cream/90 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button className="btn-ghost lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <p className="text-sm text-roast-600">Ethiopian coffee from origin to export</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/profile" className="text-right">
              <p className="text-sm font-semibold">{user?.fullName}</p>
              <p className="text-xs uppercase tracking-wide text-roast-600">
                {normalizeRole(user?.role) ? ROLE_LABELS[normalizeRole(user?.role)!] : user?.role}
              </p>
            </Link>
            <button className="btn-ghost" onClick={logout}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </header>
        <main className="p-6">{allowed ? children : <p>Loading workspace…</p>}</main>
      </div>
    </div>
  );
}
