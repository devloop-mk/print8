'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/admin/internal-orders', label: internalOrderLabels.overview, exact: true },
  { href: '/admin/internal-orders/orders', label: internalOrderLabels.allOrders },
  { href: '/admin/internal-orders/new', label: internalOrderLabels.createOrder },
  { href: '/admin/internal-orders/customers', label: internalOrderLabels.customers },
] as const;

export function InternalOrdersSubNav() {
  const pathname = usePathname();

  return (
    <nav
      className="flex flex-wrap gap-1 border-b border-ink-200 pb-3"
      aria-label={internalOrderLabels.nav}
    >
      {LINKS.map((link) => {
        const active =
          'exact' in link && link.exact
            ? pathname === link.href
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition',
              active
                ? 'bg-brand-100 text-brand-900'
                : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}