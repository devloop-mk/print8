'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import type { InternalOrderPeriodStats } from '@/lib/internal-orders/stats';
import {
  INTERNAL_ORDER_STAT_PERIODS,
  parseInternalOrderStatsPeriod,
  periodLabel,
  type InternalOrderStatsPeriod,
} from '@/lib/internal-orders/stats';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';

type Props = {
  stats: InternalOrderPeriodStats;
  /** Preserve sort/search params when switching period */
  paramKeys?: string[];
};

export function InternalOrdersPeriodStats({ stats, paramKeys }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const active = parseInternalOrderStatsPeriod(searchParams.get('period') ?? String(stats.period));

  function setPeriod(period: InternalOrderStatsPeriod) {
    const params = new URLSearchParams(searchParams.toString());
    if (period === 'all') {
      params.delete('period');
    } else {
      params.set('period', String(period));
    }
    params.delete('page');
    for (const key of paramKeys ?? ['sort', 'sortDir', 'search', 'pipeline', 'priority']) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
    startTransition(() => {
      const qs = params.toString();
      router.push(`${window.location.pathname}${qs ? `?${qs}` : ''}`);
    });
  }

  return (
    <div className={cn('space-y-3', isPending && 'opacity-70')}>
      <div className="flex flex-wrap gap-2">
        {INTERNAL_ORDER_STAT_PERIODS.map((p) => {
          const selected = active === p;
          return (
            <button
              key={String(p)}
              type="button"
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                selected
                  ? 'border-brand-600 bg-brand-100 text-brand-900'
                  : 'border-ink-200 bg-white text-ink-600 hover:border-brand-300',
              )}
            >
              {periodLabel(p)}
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ink-200 bg-white px-4 py-3">
          <p className="text-sm text-ink-500">Нарачки ({periodLabel(active)})</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">
            {stats.orderCount}
          </p>
        </div>
        <div className="rounded-xl border border-ink-200 bg-white px-4 py-3">
          <p className="text-sm text-ink-500">Вкупно парчиња</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">
            {stats.productCount}
          </p>
          <p className="text-xs text-ink-400">сума на количини по ставки</p>
        </div>
        <div className="rounded-xl border border-ink-200 bg-white px-4 py-3">
          <p className="text-sm text-ink-500">Приход</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">
            {formatPrice(stats.revenueMkd, 'mk')}
          </p>
          <p className="text-xs text-ink-400">без карго и откажани нарачки</p>
        </div>
      </div>
    </div>
  );
}