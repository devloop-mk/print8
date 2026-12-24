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

function itemHasDesignBrief(item: InternalOrderItemInput): boolean {
  const text = [item.designInstructions, item.itemNotes]
    .map((s) => s?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
  return text.length > 0;
}

/** Text instructions or order-level design files count as a received brief. */
export function initialDesignStatusForItem(
  item: InternalOrderItemInput,
  options?: { orderHasDesignAttachments?: boolean },
): InternalDesignStatus {
  if (item.designNotRequired) return 'not_required';
  if (itemHasDesignBrief(item) || options?.orderHasDesignAttachments) {
    return 'in_progress';
  }
  return 'not_started';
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
  options?: { orderHasDesignAttachments?: boolean },
): InternalDesignStatus {
  if (input.designNotRequired) return 'not_required';
  const briefReceived =
    itemHasDesignBrief(input) || Boolean(options?.orderHasDesignAttachments);
  if (!existing) {
    return initialDesignStatusForItem(input, options);
  }
  if (existing.designStatus === 'not_required' && !input.designNotRequired) {
    return initialDesignStatusForItem(input, options);
  }
  if (briefReceived && existing.designStatus === 'not_started') {
    return 'in_progress';
  }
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