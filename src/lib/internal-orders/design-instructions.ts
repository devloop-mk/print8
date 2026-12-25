import type { InternalOrderDraftPayload, InternalOrderItemInput } from './types';

/** Shared brief from the design section — applied to items that have no per-line text. */
export function applyOrderLevelDesignInstructions(
  payload: InternalOrderDraftPayload,
  orderDesignText: string,
): InternalOrderDraftPayload {
  const shared = orderDesignText.trim();
  if (!shared) return payload;
  return {
    ...payload,
    items: payload.items.map((item) => {
      if (item.designInstructions?.trim()) return item;
      return { ...item, designInstructions: shared };
    }),
  };
}

/** When editing, prefill the order-level field if every line has the same brief. */
export function sharedDesignTextFromItems(items: InternalOrderItemInput[]): string {
  const texts = items
    .map((item) => item.designInstructions?.trim() ?? '')
    .filter((text) => text.length > 0);
  if (texts.length === 0) return '';
  const first = texts[0];
  return texts.every((text) => text === first) ? first : '';
}

export function itemDesignBrief(item: {
  designInstructions?: string | null;
  itemNotes?: string | null;
}): string | null {
  const text =
    item.designInstructions?.trim() || item.itemNotes?.trim() || '';
  return text.length > 0 ? text : null;
}