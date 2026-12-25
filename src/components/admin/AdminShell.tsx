'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  LogOut,
  ExternalLink,
  Palette,
  FileText,
  Shirt,
  Mail,
  Megaphone,
  TicketPercent,
  ListOrdered,
  ClipboardList,
} from 'lucide-react';
import { adminStrings } from '@/lib/admin/strings';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/brand/Logo';
import { NavigationProgress } from '@/components/navigation/NavigationProgress';

const NAV_ITEMS = [
  {
    href: '/admin',
    label: adminStrings.dashboard,
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: '/admin/orders',
    label: adminStrings.orders,
    icon: Package,
    exact: false,
  },
  {
    href: '/admin/internal-orders',
    label: 'Интерни нарачки',
    icon: ClipboardList,
    exact: false,
  },
  {
    href: '/admin/messages',
    label: adminStrings.messages,
    icon: Mail,
    exact: false,
  },
  {
    href: '/admin/newsletter',
    label: adminStrings.newsletter.nav,
    icon: Megaphone,
    exact: false,
  },
  {
    href: '/admin/coupons',
    label: adminStrings.coupons.nav,
    icon: TicketPercent,
    exact: false,
  },
  {
    href: '/admin/designs',
    label: adminStrings.designs,
    icon: Palette,
    exact: false,
  },
  {
    href: '/admin/product-designs',
    label: adminStrings.productDesigns,
    icon: Shirt,
    exact: false,
  },
  {
    href: '/admin/ordering',
    label: adminStrings.ordering.nav,
    icon: ListOrdered,
    exact: false,
  },
  {
    href: '/admin/content',
    label: adminStrings.content,
    icon: FileText,
    exact: false,
  },
];

/** Wider main area for data-heavy internal order list (extra table columns). */
function adminShellMaxWidthClass(pathname: string): string {
  if (pathname === '/admin/internal-orders/orders') {
    return 'max-w-[100rem]';
  }
  return 'max-w-7xl';
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const shellMaxWidth = adminShellMaxWidthClass(pathname);

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-ink-50">
      <NavigationProgress />
      <div className={cn('mx-auto flex min-h-screen w-full', shellMaxWidth)}>
        <aside className="hidden w-56 shrink-0 border-r border-ink-200 bg-white px-3 py-5 lg:block xl:w-64 xl:px-4 xl:py-6">
          <div className="mb-8 px-2">
            <Logo className="mb-3 h-8" />
            <h1 className="text-lg font-semibold text-ink-900">{adminStrings.admin}</h1>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition',
                    active
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 space-y-1 border-t border-ink-100 pt-4">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-ink-50"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              {adminStrings.viewWebsite}
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-ink-50"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {adminStrings.logout}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-200 bg-white/95 px-3 py-3 backdrop-blur md:px-6 lg:hidden">
            <div className="flex items-center gap-3">
              <Logo variant="mark" className="h-8 w-8" />
              <p className="text-sm font-medium text-ink-900">{adminStrings.admin}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-2 py-1.5 text-sm text-ink-600 hover:bg-ink-50"
            >
              {adminStrings.logout}
            </button>
          </header>

          <main
            className={cn(
              'flex-1 px-3 py-4 pb-24 md:px-6 md:py-6 md:pb-6 lg:px-8',
              pathname === '/admin/internal-orders/orders' && 'xl:px-10',
            )}
          >
            {children}
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white/95 backdrop-blur lg:hidden">
            <div className="mx-auto flex max-w-7xl items-stretch gap-1 overflow-x-auto px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
              {NAV_ITEMS.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex w-16 shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium transition',
                      active ? 'text-brand-700' : 'text-ink-500',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="w-full truncate text-center">{item.label}</span>
                  </Link>
                );
              })}
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="flex w-16 shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium text-ink-500"
              >
                <ExternalLink className="h-5 w-5" />
                <span className="w-full truncate text-center">Сајт</span>
              </a>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
