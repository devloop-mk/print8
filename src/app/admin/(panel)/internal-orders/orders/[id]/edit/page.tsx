import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products } from '@/lib/data/catalog';
import { getInternalOrder } from '@/lib/internal-orders/db';
import { internalOrderToDraftPayload } from '@/lib/internal-orders/order-form';
import { InternalOrderCreateForm } from '@/components/internal-orders/InternalOrderCreateForm';

export default async function InternalOrderEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let order;
  try {
    order = await getInternalOrder(id);
  } catch {
    notFound();
  }
  if (!order) notFound();

  const catalogOptions = products.map((p) => ({
    id: p.id,
    label: p.id.replace(/-/g, ' '),
  }));

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-500">
        <Link href={`/admin/internal-orders/orders/${id}`} className="text-brand-700 hover:underline">
          ← {order.orderNumber}
        </Link>
      </p>
      <h1 className="text-xl font-semibold text-ink-900">Уреди нарачка</h1>
      <InternalOrderCreateForm
        catalogOptions={catalogOptions}
        initialPayload={internalOrderToDraftPayload(order)}
        editOrderId={order.id}
        editOrderNumber={order.orderNumber}
        initialAttachments={order.attachments}
      />
    </div>
  );
}