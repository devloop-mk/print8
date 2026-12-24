import { Suspense } from 'react';
import { getInternalOrderPeriodStats, getOverviewMetrics } from '@/lib/internal-orders/db';
import {
  InternalOverviewHeader,
  InternalOverviewMetrics,
} from '@/components/internal-orders/InternalOverviewMetrics';
import { InternalOrdersPeriodStats } from '@/components/internal-orders/InternalOrdersPeriodStats';
import { parseInternalOrderStatsPeriod } from '@/lib/internal-orders/stats';
import { AdminPageLoading } from '@/components/admin/AdminPageLoading';

export default async function InternalOrdersOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const statsPeriod = parseInternalOrderStatsPeriod(params.period);

  let metrics;
  let stats;
  try {
    [metrics, stats] = await Promise.all([
      getOverviewMetrics(),
      getInternalOrderPeriodStats(statsPeriod),
    ]);
  } catch {
    metrics = {
      newToday: 0,
      awaitingDesign: 0,
      designInProgress: 0,
      waitingApproval: 0,
      readyForProduction: 0,
      productionInProgress: 0,
      readyForPacking: 0,
      packed: 0,
      overdue: 0,
      completedToday: 0,
    };
    stats = {
      period: statsPeriod,
      orderCount: 0,
      productCount: 0,
      revenueMkd: 0,
    };
  }

  return (
    <div className="space-y-6">
      <InternalOverviewHeader />
      <Suspense fallback={<AdminPageLoading label="Се вчитува…" />}>
        <InternalOrdersPeriodStats stats={stats} />
      </Suspense>
      <InternalOverviewMetrics metrics={metrics} />
    </div>
  );
}