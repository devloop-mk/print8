import { products } from '@/lib/data/catalog';
import { InternalOrderCreateForm } from '@/components/internal-orders/InternalOrderCreateForm';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { nanoid } from 'nanoid';
import { getCustomerById } from '@/lib/internal-orders/db';
import type { InternalOrderDraftPayload } from '@/lib/internal-orders/types';

export default async function InternalOrderNewPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  const { customerId } = await searchParams;
  const catalogOptions = products.map((p) => ({
    id: p.id,
    label: p.id.replace(/-/g, ' '),
  }));

  let initialPayload: InternalOrderDraftPayload | undefined;
  if (customerId) {
    const customer = await getCustomerById(customerId);
    if (customer) {
      initialPayload = {
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.phone ?? '',
        instagramUsername: customer.instagramUsername ?? '',
        orderSource: 'instagram',
        deliveryMethod: 'pickup',
        priority: 'normal',
        paymentStatus: 'unpaid',
        items: [{ id: nanoid(), title: '', quantity: 1, designNotRequired: false }],
      };
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink-900">
        {internalOrderLabels.createOrder}
      </h1>
      <InternalOrderCreateForm
        catalogOptions={catalogOptions}
        initialPayload={initialPayload}
      />
    </div>
  );
}