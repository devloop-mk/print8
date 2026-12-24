import Link from 'next/link';
import { listDesignQueueItems } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';

export default async function InternalDesignQueuePage() {
  let items: Awaited<ReturnType<typeof listDesignQueueItems>> = [];
  let error: string | null = null;
  try {
    items = await listDesignQueueItems();
  } catch (err) {
    error = err instanceof Error ? err.message : 'Грешка';
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink-900">{internalOrderLabels.designQueue}</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <ul className="space-y-3">
        {items.map((item) => (
          <li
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
            <p className="text-ink-900">{item.title}</p>
            <p className="text-sm text-ink-500">
              {internalOrderLabels.designStatus[item.designStatus]} · кол. {item.quantity}
            </p>
          </li>
        ))}
        {items.length === 0 && !error && (
          <li className="rounded-xl border border-dashed border-ink-200 p-8 text-center text-ink-500">
            Нема ставки во дизајн редот.
          </li>
        )}
      </ul>
    </div>
  );
}