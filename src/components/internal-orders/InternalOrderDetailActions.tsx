'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { InternalOrderItemRecord, InternalOrderWithItems } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { internalStaffHeaders } from '@/components/internal-orders/InternalStaffBar';

export function InternalOrderDetailActions({ order }: { order: InternalOrderWithItems }) {
  const router = useRouter();

  async function patchDesign(item: InternalOrderItemRecord, designStatus: string) {
    const res = await fetch(`/api/admin/internal-orders/items/${item.id}/design`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify({ designStatus }),
    });
    if (res.ok) router.refresh();
  }

  async function patchProduction(
    item: InternalOrderItemRecord,
    body: Record<string, unknown>,
  ) {
    const res = await fetch(`/api/admin/internal-orders/items/${item.id}/production`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify(body),
    });
    if (res.ok) router.refresh();
  }

  async function packOrder() {
    const res = await fetch(`/api/admin/internal-orders/orders/${order.id}/pack`, {
      method: 'POST',
      headers: internalStaffHeaders(),
    });
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-6">
      {order.items.map((item) => (
        <article
          key={item.id}
          className="rounded-xl border border-ink-200 bg-white p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-ink-900">
                {item.title} × {item.quantity}
              </h3>
              <p className="text-sm text-ink-500">
                {[item.size, item.color].filter(Boolean).join(' · ')}
              </p>
            </div>
            <p className="text-sm text-ink-600">
              {internalOrderLabels.designStatus[item.designStatus]} ·{' '}
              {internalOrderLabels.productionStatus[item.productionStatus]}
              {item.productionQtyDone > 0 &&
                ` (${item.productionQtyDone}/${item.quantity})`}
            </p>
          </div>
          {item.designInstructions && (
            <p className="mt-2 text-sm text-ink-700">{item.designInstructions}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void patchDesign(item, 'in_progress')}
            >
              Започни дизајн
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void patchDesign(item, 'waiting_approval')}
            >
              Чека одобрување
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void patchDesign(item, 'approved')}
            >
              Одобрен за производство
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void patchProduction(item, {
                  productionStatus: 'in_progress',
                })
              }
            >
              Производство стартува
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void patchProduction(item, {
                  productionQtyDone: item.quantity,
                  productionStatus: 'completed',
                })
              }
            >
              Произведено
            </Button>
          </div>
        </article>
      ))}

      <Button onClick={() => void packOrder()}>Маркирај спакувано</Button>
    </div>
  );
}