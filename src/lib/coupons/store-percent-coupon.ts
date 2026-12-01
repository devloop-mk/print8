/** Public site codes like BF8: flat % off merchandise (see coupon `note`). */

export const STORE_PERCENT_NOTE_PREFIX = 'store_percent';

/** How much of the order subtotal BF8 removes (merchandise only — not delivery). */
export const BLACK_FRIDAY_PERCENT = 8;

export const BLACK_FRIDAY_COUPON_CODE = 'BF8';
export const BLACK_FRIDAY_LANDING_PATH = '/black-friday';
export const BLACK_FRIDAY_COUPON_ID = 'promo-black-friday-bf8';

/** Upper bound when applying percent; actual discount is still subtotal × %. */
export const BLACK_FRIDAY_DISCOUNT_CAP_MKD = 999_999;

export function storePercentNote(percent: number): string {
  return `${STORE_PERCENT_NOTE_PREFIX}|${percent}`;
}

export function parseStorePercentNote(
  note: string | null | undefined,
): number | null {
  if (!note?.trim()) return null;
  const parts = note.trim().split('|');
  if (parts[0]?.trim().toLowerCase() !== STORE_PERCENT_NOTE_PREFIX) return null;
  const percent = Number(parts[1]);
  if (!Number.isFinite(percent) || percent <= 0 || percent > 100) return null;
  return percent;
}