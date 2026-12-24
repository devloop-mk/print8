import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCustomerById, listOrdersForCustomer } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { formatAdminDate } from '@/lib/admin/strings';
import { formatPrice } from '@/lib/utils';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';

export default async function InternalCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let customer;
  let orders;
  try {
    customer = await getCustomerById(id);
    orders = customer ? await listOrdersForCustomer(id) : [];
  } catch {
    notFound();
  }
  if (!customer) notFound();

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-500">
        <Link href="/admin/internal-orders/customers" className="text-brand-700 hover:underline">
          ← Клиенти
        </Link>
      </p>

      <div>
        <h1 className="text-2xl font-semibold text-ink-900">{customer.fullName}</h1>
        <p className="mt-1 text-sm text-ink-600">
          {[customer.phone, customer.instagramUsername].filter(Boolean).join(' · ') || '—'}
        </p>
        {customer.notes ? (
          <p className="mt-2 text-sm text-ink-700">{customer.notes}</p>
        ) : null}
        <p className="mt-2 text-xs text-ink-400">
          Евиденција од {formatAdminDate(customer.createdAt)}
        </p>
      </div>

      <section className="rounded-xl border border-ink-200 bg-white">
        <h2 className="border-b border-ink-100 px-4 py-3 font-semibold text-ink-900">
          Нарачки ({orders.length})
        </h2>
        {orders.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-500">Сè уште нема нарачки.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <Link
                    href={`/admin/internal-orders/orders/${order.id}`}
                    className="font-medium text-brand-800 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="text-xs text-ink-500">{formatAdminDate(order.submittedAt)}</p>
                </div>
                <InternalOrderPipelineBadge status={order.pipelineStatus} size="sm" />
                <p className="text-sm font-medium tabular-nums text-ink-900">
                  {order.totalMkd != null ? formatPrice(order.totalMkd, 'mk') : '—'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href={`/admin/internal-orders/new?customerId=${customer.id}`}
        className="inline-flex rounded-lg border-2 border-brand-700 bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
      >
        Нова нарачка за овој клиент
      </Link>
    </div>
  );
}