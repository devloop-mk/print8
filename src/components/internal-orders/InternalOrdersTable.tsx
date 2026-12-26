'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { InternalOrderListEntry, InternalOrderListLine } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import {
  parseInternalOrderSort,
  toggleSortDirection,
  type InternalOrderSortColumn,
} from '@/lib/internal-orders/sort';
import { formatAdminDate } from '@/lib/admin/strings';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';
import { InternalOrdersPeriodStats } from '@/components/internal-orders/InternalOrdersPeriodStats';
import { InternalOrdersListFilters } from '@/components/internal-orders/InternalOrdersListFilters';
import type { InternalOrderPeriodStats } from '@/lib/internal-orders/stats';
import { parseInternalOrderStatsPeriod } from '@/lib/internal-orders/stats';
import { CatalogPagination } from '@/components/catalog/CatalogPagination';
import {
  clampInternalOrderPage,
  getInternalOrderPageCount,
  INTERNAL_ORDERS_PAGE_SIZE,
} from '@/lib/internal-orders/list-pagination';

const COLUMNS: Array<{
  id: InternalOrderSortColumn;
  label: string;
  className?: string;
}> = [
  { id: 'order_number', label: 'Број' },
  { id: 'manual_serial', label: 'Ред. бр.' },
  { id: 'customer_name', label: 'Клиент' },
  { id: 'pipeline_status', label: 'Статус' },
  { id: 'priority', label: 'Приоритет' },
  { id: 'total_mkd', label: 'Вкупно', className: 'text-right' },
  { id: 'submitted_at', label: 'Поднесена' },
];

function formatProductLines(lines: InternalOrderListLine[]): string {
  if (lines.length === 0) return '—';
  return lines.map((line) => `${line.quantity}× ${line.title}`).join(', ');
}

type Props = {
  orders: InternalOrderListEntry[];
  total: number;
  page: number;
  pageSize?: number;
  loadError: string | null;
  stats: InternalOrderPeriodStats;
};

export function InternalOrdersTable({
  orders,
  total,
  page,
  pageSize = INTERNAL_ORDERS_PAGE_SIZE,
  loadError,
  stats,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const search = searchParams.get('search') ?? '';
  const { column: sortColumn, direction: sortDir } = parseInternalOrderSort(
    searchParams.get('sort'),
    searchParams.get('sortDir'),
  );

  const statsPeriod = parseInternalOrderStatsPeriod(searchParams.get('period'));
  const currentPage = clampInternalOrderPage(page, total, pageSize);
  const totalPages = getInternalOrderPageCount(total, pageSize);
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = (currentPage - 1) * pageSize + orders.length;

  function pushParams(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    const touchesPage = Object.prototype.hasOwnProperty.call(next, 'page');
    for (const [key, value] of Object.entries(next)) {
      if (value == null || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    if (!touchesPage) {
      params.delete('page');
    }
    if (statsPeriod !== 'all') {
      params.set('period', String(statsPeriod));
    }
    startTransition(() => {
      router.push(`/admin/internal-orders/orders?${params.toString()}`);
    });
  }

  function onHeaderClick(column: InternalOrderSortColumn) {
    const nextDir = toggleSortDirection(column, sortColumn, sortDir);
    pushParams({ sort: column, sortDir: nextDir });
  }

  function onSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const value = (form.elements.namedItem('search') as HTMLInputElement).value;
    pushParams({
      search: value.trim() || undefined,
      sort: sortColumn,
      sortDir,
    });
  }

  function sortIcon(column: InternalOrderSortColumn) {
    if (column !== sortColumn) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-brand-700" aria-hidden />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-brand-700" aria-hidden />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-ink-900">{internalOrderLabels.allOrders}</h1>
        <p className="text-sm text-ink-500">
          {total} нарачки во избраниот период
          {total > 0 && totalPages > 1
            ? ` · прикажани ${rangeStart}–${rangeEnd}`
            : ''}
        </p>
      </div>

      <InternalOrdersPeriodStats stats={stats} />

      <InternalOrdersListFilters />

      <form className="flex flex-wrap gap-2" onSubmit={onSearchSubmit}>
        <input
          name="search"
          defaultValue={search}
          key={search}
          placeholder="Број, клиент, производ, дизајн…"
          className="min-w-[16rem] flex-1 rounded-md border border-ink-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg border-2 border-brand-700 bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Пребарај
        </button>
      </form>

      {loadError && <p className="text-sm text-red-600">{loadError}</p>}

      <div className="relative overflow-x-auto rounded-xl border border-ink-200 bg-white">
        {isPending ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70">
            <LoadingIndicator label="Се вчитува…" size="sm" />
          </div>
        ) : null}
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-ink-600">
            <tr>
              {COLUMNS.map((col) => (
                <Fragment key={col.id}>
                  <th className={cn('px-3 py-2 font-medium', col.className)}>
                    <button
                      type="button"
                      onClick={() => onHeaderClick(col.id)}
                      className={cn(
                        'inline-flex w-full items-center gap-1.5 hover:text-ink-900',
                        col.className?.includes('text-right') && 'justify-end',
                        sortColumn === col.id && 'text-brand-800',
                      )}
                      aria-sort={
                        sortColumn === col.id
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>{col.label}</span>
                      {sortIcon(col.id)}
                    </button>
                  </th>
                  {col.id === 'customer_name' ? (
                    <>
                      <th className="min-w-[10rem] px-3 py-2 font-medium text-ink-600">
                        Производи
                      </th>
                      <th className="min-w-[12rem] max-w-[18rem] px-3 py-2 font-medium text-ink-600">
                        Дизајн / персонализација
                      </th>
                    </>
                  ) : null}
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-ink-100 hover:bg-brand-50/40">
                <td className="px-3 py-2">
                  <Link
                    href={`/admin/internal-orders/orders/${order.id}`}
                    className="font-medium text-brand-800 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-3 py-2 tabular-nums text-ink-700">
                  {order.manualSerial ?? '—'}
                </td>
                <td className="px-3 py-2">{order.customerName}</td>
                <td className="max-w-[14rem] px-3 py-2 align-top text-ink-800">
                  {order.lines.length <= 1 ? (
                    <span>{formatProductLines(order.lines)}</span>
                  ) : (
                    <ul className="list-none space-y-1">
                      {order.lines.map((line, index) => (
                        <li key={index}>
                          {line.quantity}× {line.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="max-w-[18rem] px-3 py-2 align-top text-ink-700">
                  {order.lines.length === 0 ? (
                    '—'
                  ) : (
                    <ul className="list-none space-y-1.5">
                      {order.lines.map((line, index) => (
                        <li key={index} className="whitespace-pre-wrap break-words">
                          {order.lines.length > 1 && (
                            <span className="font-medium text-ink-900">{line.title}: </span>
                          )}
                          {line.designBrief ?? (
                            <span className="text-ink-400">—</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="px-3 py-2">
                  <InternalOrderPipelineBadge status={order.pipelineStatus} size="md" />
                </td>
                <td className="px-3 py-2">
                  {internalOrderLabels.priority[order.priority]}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {order.totalMkd != null ? formatPrice(order.totalMkd, 'mk') : '—'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-ink-500">
                  {formatAdminDate(order.submittedAt)}
                </td>
              </tr>
            ))}
            {orders.length === 0 && !loadError && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-ink-500">
                  Нема интерни нарачки.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CatalogPagination
        page={currentPage}
        totalItems={total}
        pageSize={pageSize}
        onPageChange={(nextPage) =>
          pushParams({ page: nextPage <= 1 ? undefined : String(nextPage) })
        }
        previousLabel="Претходна"
        nextLabel="Следна"
        pageLabel={(current, pages) => `Страница ${current} од ${pages}`}
        className="border-t-0 pt-2"
      />
    </div>
  );
}