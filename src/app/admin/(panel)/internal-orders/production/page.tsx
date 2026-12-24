import Link from 'next/link';
import { listProductionQueueItems } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';

export default async function InternalProductionQueuePage() {
  let items: Awaited<ReturnType<typeof listProductionQueueItems>> = [];
  let error: string | null = null;
  try {
    items = await listProductionQueueItems();
  } catch (err) {
    error = err instanceof Error ? err.message : 'Грешка';
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink-900">
        {internalOrderLabels.productionQueue}
      </h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-ink-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/internal-orders/orders/${item.order.id}`}
                className="font-semibold text-brand-800 hover:underline"
              >
                {item.order.orderNumber}
              </Link>
              <InternalOrderPipelineBadge status={item.order.pipelineStatus} size="sm" />
            </div>
            <p className="mt-1 font-medium text-ink-900">{item.title}</p>
            <p className="text-sm text-ink-600">
              {item.quantity} пар. · {[item.size, item.color].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-2 text-sm text-ink-500">
              {internalOrderLabels.productionStatus[item.productionStatus]}
              {item.productionQtyDone > 0 &&
                ` (${item.productionQtyDone}/${item.quantity})`}
            </p>
          </article>
        ))}
      </div>
      {items.length === 0 && !error && (
        <p className="rounded-xl border border-dashed border-ink-200 p-8 text-center text-ink-500">
          Нема работа во производство.
        </p>
      )}
    </div>
  );
}