import { normalizeCouponCode } from '@/lib/db/coupons';

/** Separators users sometimes paste when trying to stack multiple codes. */
const MULTI_CODE_PATTERN = /[,;+|]/;

/** Two or more space-separated tokens (before whitespace is stripped). */
const MULTI_TOKEN_PATTERN = /\S+\s+\S+/;

export function looksLikeMultipleCouponCodes(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (MULTI_CODE_PATTERN.test(trimmed)) return true;
  return MULTI_TOKEN_PATTERN.test(trimmed);
}

/**
 * Checkout accepts exactly one coupon per order.
 * Returns normalized code or null if missing / multiple / invalid shape.
 */
export function parseSingleCheckoutCouponCode(
  raw: string | null | undefined,
): string | null {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return null;
  if (looksLikeMultipleCouponCodes(trimmed)) return null;
  const code = normalizeCouponCode(trimmed);
  if (code.length < 2 || code.length > 40) return null;
  return code;
}