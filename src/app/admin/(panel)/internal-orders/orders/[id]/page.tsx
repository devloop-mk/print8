import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getInternalOrder, getOrderActivity } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { formatAdminDate } from '@/lib/admin/strings';
import { cn, formatPrice } from '@/lib/utils';
import { InternalOrderPipelineBar } from '@/components/internal-orders/InternalOrderPipelineBar';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';
import { InternalOrderFullDetails } from '@/components/internal-orders/InternalOrderFullDetails';
import { formatActivityAction } from '@/lib/internal-orders/activity-labels';
import { InternalOrderDeleteButton } from '@/components/internal-orders/InternalOrderDeleteButton';
import { InternalOrderManualSerialEditor } from '@/components/internal-orders/InternalOrderManualSerialEditor';

export default async function InternalOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let order;
  let activity;
  try {
    order = await getInternalOrder(id);
    activity = order ? await getOrderActivity(id) : [];
  } catch {
    notFound();
  }
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-ink-500">
          <Link href="/admin/internal-orders/orders" className="text-brand-700 hover:underline">
            ← Сите нарачки
          </Link>
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-ink-900">
          {order.orderNumber}
          {order.manualSerial ? (
            <span className="ml-2 text-lg font-medium text-ink-500">· р.б. {order.manualSerial}</span>
          ) : null}
        </h1>
        <InternalOrderManualSerialEditor orderId={order.id} initialValue={order.manualSerial} />
        <p className="text-sm text-ink-600">
          {order.customerName}
          {order.customerPhone ? ` · ${order.customerPhone}` : ''}
          {order.instagramUsername ? ` · ${order.instagramUsername}` : ''}
        </p>
        <div
          className={cn(
            'mt-3 rounded-r-xl border-l-4 bg-ink-50/90 py-3 pl-4 pr-3',
            order.pipelineStatus === 'confirmed' && 'border-l-sky-500',
            order.pipelineStatus === 'design_ready' && 'border-l-amber-500',
            order.pipelineStatus === 'printed' && 'border-l-violet-600',
            order.pipelineStatus === 'dispatched' && 'border-l-emerald-600',
          )}
        >
          <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
            Тековен статус
          </p>
          <InternalOrderPipelineBadge
            status={order.pipelineStatus}
            size="lg"
            className="mt-2"
          />
        </div>
        <p className="mt-1 text-sm text-ink-500">
          {internalOrderLabels.priority[order.priority]} ·{' '}
          {formatAdminDate(order.submittedAt)}
          {order.deadlineAt && ` · рок ${formatAdminDate(order.deadlineAt)}`}
        </p>
        {order.totalMkd != null && (
          <p className="mt-1 font-medium text-ink-900">{formatPrice(order.totalMkd, 'mk')}</p>
        )}
        <p className="mt-3">
          <Link
            href={`/admin/internal-orders/orders/${order.id}/edit`}
            className="inline-flex rounded-lg border-2 border-brand-700 bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500"
          >
            Уреди нарачка
          </Link>
        </p>
      </div>

      <InternalOrderPipelineBar order={order} />

      <InternalOrderFullDetails order={order} />

      <section className="rounded-xl border border-ink-200 bg-white p-4">
        <h2 className="font-semibold text-ink-900">Активност</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-700">
          {activity.map((entry) => (
            <li key={entry.id}>
              <span className="text-ink-500">{formatAdminDate(entry.createdAt, 'long')}</span>
              {' — '}
              {formatActivityAction(entry.action, entry.detail)}
            </li>
          ))}
          {activity.length === 0 && (
            <li className="text-ink-500">Нема записи.</li>
          )}
        </ul>
      </section>

      <section className="rounded-xl border border-red-200 bg-red-50/40 p-4">
        <h2 className="text-sm font-semibold text-red-900">Опасна зона</h2>
        <p className="mt-1 text-sm text-red-800/90">
          Бришење е трајно и важи само за оваа интерна евиденција (не за онлајн нарачки).
        </p>
        <div className="mt-3">
          <InternalOrderDeleteButton orderId={order.id} orderNumber={order.orderNumber} />
        </div>
      </section>
    </div>
  );
}