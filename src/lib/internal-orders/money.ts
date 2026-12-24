import type { InternalOrderDraftPayload, InternalOrderItemInput } from './types';

export function lineTotal(item: InternalOrderItemInput): number {
  const unit = item.unitPriceMkd ?? 0;
  return Math.round(unit * item.quantity);
}

export function computeOrderTotals(payload: InternalOrderDraftPayload): {
  subtotalMkd: number;
  totalMkd: number;
} {
  const subtotal = payload.items.reduce((sum, item) => sum + lineTotal(item), 0);
  const delivery = payload.deliveryCostMkd ?? 0;
  const discount = payload.discountMkd ?? 0;
  const total = Math.max(0, Math.round(subtotal + delivery - discount));
  return { subtotalMkd: subtotal, totalMkd: total };
}

/** Product revenue for metrics — order total minus cargo/delivery fee. */
export function internalOrderProductRevenueMkd(order: {
  totalMkd: number | null;
  deliveryCostMkd: number | null;
}): number {
  const total = Number(order.totalMkd ?? 0);
  const delivery = Number(order.deliveryCostMkd ?? 0);
  if (!Number.isFinite(delivery) || delivery <= 0) {
    return Math.max(0, total);
  }
  return Math.max(0, total - delivery);
}