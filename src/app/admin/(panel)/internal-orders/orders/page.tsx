import { Suspense } from 'react';
import { getInternalOrderPeriodStats, listInternalOrders } from '@/lib/internal-orders/db';
import { parseInternalOrderSort } from '@/lib/internal-orders/sort';
import { parseInternalOrderStatsPeriod, type InternalOrderPeriodStats } from '@/lib/internal-orders/stats';
import { parseInternalOrderPipelineFilter } from '@/lib/internal-orders/pipeline';
import { parseInternalOrderPriorityFilter } from '@/lib/internal-orders/list-filters';
import { InternalOrdersTable } from '@/components/internal-orders/InternalOrdersTable';
import { AdminPageLoading } from '@/components/admin/AdminPageLoading';
import {
  INTERNAL_ORDERS_PAGE_SIZE,
  parseInternalOrderPage,
} from '@/lib/internal-orders/list-pagination';

export default async function InternalOrdersListPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    lifecycle?: string;
    sort?: string;
    sortDir?: string;
    period?: string;
    pipeline?: string;
    priority?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const page = parseInternalOrderPage(params.page);
  const { column, direction } = parseInternalOrderSort(params.sort, params.sortDir);
  const statsPeriod = parseInternalOrderStatsPeriod(params.period);
  const pipelineFilter = parseInternalOrderPipelineFilter(params.pipeline);
  const priorityFilter = parseInternalOrderPriorityFilter(params.priority);

  let orders: Awaited<ReturnType<typeof listInternalOrders>> = { orders: [], total: 0 };
  let loadError: string | null = null;
  let stats: InternalOrderPeriodStats = {
    period: statsPeriod,
    orderCount: 0,
    productCount: 0,
    revenueMkd: 0,
  };

  try {
    [orders, stats] = await Promise.all([
      listInternalOrders({
        search: params.search,
        lifecycle: params.lifecycle,
        pipelineStatus: pipelineFilter === 'all' ? undefined : pipelineFilter,
        priority: priorityFilter === 'all' ? undefined : priorityFilter,
        sortColumn: column,
        sortDir: direction,
        statsPeriod,
        page,
        pageSize: INTERNAL_ORDERS_PAGE_SIZE,
      }),
      getInternalOrderPeriodStats(statsPeriod),
    ]);
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Грешка';
  }

  return (
    <Suspense fallback={<AdminPageLoading label="Се вчитува…" />}>
      <InternalOrdersTable
        orders={orders.orders}
        total={orders.total}
        page={page}
        pageSize={INTERNAL_ORDERS_PAGE_SIZE}
        loadError={loadError}
        stats={stats}
      />
    </Suspense>
  );
}