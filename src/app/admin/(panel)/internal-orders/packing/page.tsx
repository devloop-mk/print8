import Link from 'next/link';
import { listPackingOrders } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';

export default async function InternalPackingPage() {
  let orders: Awaited<ReturnType<typeof listPackingOrders>> = [];
  let error: string | null = null;
  try {
    orders = await listPackingOrders();
  } catch (err) {
    error = err instanceof Error ? err.message : 'Грешка';
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink-900">{internalOrderLabels.packing}</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-3">
        {orders.map((order) => (
          <article
            key={order.id}
            className="rounded-xl border border-ink-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/internal-orders/orders/${order.id}`}
                className="text-lg font-semibold text-brand-800 hover:underline"
              >
                {order.orderNumber}
              </Link>
              <InternalOrderPipelineBadge status={order.pipelineStatus} size="sm" />
            </div>
            <p className="text-ink-700">{order.customerName}</p>
            <p className="text-sm text-ink-500">
              {internalOrderLabels.deliveryMethod[order.deliveryMethod]} ·{' '}
              {internalOrderLabels.fulfillmentStatus[order.fulfillmentStatus]}
            </p>
            <ul className="mt-2 text-sm text-ink-600">
              {order.items.map((item) => (
                <li key={item.id}>
                  {item.quantity}× {item.title} {item.size ?? ''}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      {orders.length === 0 && !error && (
        <p className="rounded-xl border border-dashed border-ink-200 p-8 text-center text-ink-500">
          Нема нарачки спремни за пакување.
        </p>
      )}
    </div>
  );
}