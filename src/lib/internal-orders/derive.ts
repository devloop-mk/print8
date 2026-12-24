import type {
  InternalDesignStatus,
  InternalFulfillmentStatus,
  InternalLifecycleStatus,
  InternalOrderItemInput,
  InternalOrderItemRecord,
  InternalProductionStatus,
} from './types';

export function initialDesignStatus(designNotRequired?: boolean): InternalDesignStatus {
  return designNotRequired ? 'not_required' : 'not_started';
}

export function initialProductionStatus(
  designStatus: InternalDesignStatus,
): InternalProductionStatus {
  if (designStatus === 'approved' || designStatus === 'not_required') {
    return 'waiting';
  }
  return 'waiting';
}

/** Preserve workflow fields when staff edits order lines. */
export function designStatusOnItemEdit(
  input: InternalOrderItemInput,
  existing: InternalOrderItemRecord | undefined,
): InternalDesignStatus {
  if (input.designNotRequired) return 'not_required';
  if (!existing) return initialDesignStatus(false);
  if (existing.designStatus === 'not_required') return 'not_started';
  return existing.designStatus;
}

export function itemReadyForProduction(item: InternalOrderItemRecord): boolean {
  return (
    item.designStatus === 'approved' || item.designStatus === 'not_required'
  );
}

export function itemProductionComplete(item: InternalOrderItemRecord): boolean {
  return (
    item.productionStatus === 'completed' ||
    item.productionQtyDone >= item.quantity
  );
}

export function deriveLifecycleStatus(
  items: InternalOrderItemRecord[],
  current: InternalLifecycleStatus,
  fulfillment: InternalFulfillmentStatus,
): InternalLifecycleStatus {
  if (current === 'cancelled' || current === 'completed') {
    return current;
  }

  if (items.length === 0) {
    return current === 'confirmed' ? 'confirmed' : 'in_progress';
  }

  const allProduced = items.every(itemProductionComplete);
  const anyStarted =
    items.some((i) => i.designStatus !== 'not_started' && i.designStatus !== 'not_required') ||
    items.some((i) => i.productionStatus !== 'waiting');

  if (
    fulfillment === 'fulfillment_completed' ||
    fulfillment === 'ready_for_pickup' ||
    fulfillment === 'shipped'
  ) {
    return 'ready';
  }

  if (allProduced && (fulfillment === 'packed' || fulfillment === 'ready_to_pack')) {
    return 'ready';
  }

  if (anyStarted) {
    return 'in_progress';
  }

  return current;
}