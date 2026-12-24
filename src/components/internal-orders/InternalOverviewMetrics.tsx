import Link from 'next/link';
import type { InternalOverviewMetrics } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';

const CARDS: Array<{
  key: keyof InternalOverviewMetrics;
  label: string;
  href: string;
  urgent?: boolean;
}> = [
  { key: 'newToday', label: 'Нови денес', href: '/admin/internal-orders/orders' },
  {
    key: 'awaitingDesign',
    label: 'Чекаат дизајн',
    href: '/admin/internal-orders/orders?pipeline=confirmed',
  },
  {
    key: 'designInProgress',
    label: 'Дизајн во тек',
    href: '/admin/internal-orders/orders?pipeline=confirmed',
  },
  {
    key: 'waitingApproval',
    label: 'Чекаат одобрување',
    href: '/admin/internal-orders/orders?pipeline=confirmed',
  },
  {
    key: 'readyForProduction',
    label: 'За производство',
    href: '/admin/internal-orders/orders?pipeline=design_ready',
  },
  {
    key: 'productionInProgress',
    label: 'Во печатење',
    href: '/admin/internal-orders/orders?pipeline=design_ready',
  },
  {
    key: 'readyForPacking',
    label: 'За испорака',
    href: '/admin/internal-orders/orders?pipeline=printed',
  },
  { key: 'overdue', label: 'Истечен рок', href: '/admin/internal-orders/orders', urgent: true },
  { key: 'completedToday', label: 'Завршени денес', href: '/admin/internal-orders/orders' },
];

export function InternalOverviewMetrics({ metrics }: { metrics: InternalOverviewMetrics }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {CARDS.map((card) => (
        <Link
          key={card.key}
          href={card.href}
          className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm transition hover:border-brand-300"
        >
          <p className="text-sm text-ink-500">{card.label}</p>
          <p
            className={
              card.urgent && metrics[card.key] > 0
                ? 'mt-1 text-3xl font-semibold text-red-600'
                : 'mt-1 text-3xl font-semibold text-ink-900'
            }
          >
            {metrics[card.key]}
          </p>
        </Link>
      ))}
    </div>
  );
}

export function InternalOverviewHeader() {
  return (
    <div>
      <h1 className="text-xl font-semibold text-ink-900 sm:text-2xl">
        {internalOrderLabels.nav}
      </h1>
      <p className="mt-1 text-sm text-ink-500">
        Офлајн нарачки — Instagram, телефон, WhatsApp и продавница. Онлајн нарачките се на{' '}
        <Link href="/admin/orders" className="text-brand-700 underline">
          посебен список
        </Link>
        .
      </p>
    </div>
  );
}