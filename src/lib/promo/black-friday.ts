import { unstable_cache } from 'next/cache';
import {
  BLACK_FRIDAY_COUPON_CODE,
  BLACK_FRIDAY_COUPON_ID,
  BLACK_FRIDAY_DISCOUNT_CAP_MKD,
  BLACK_FRIDAY_PERCENT,
  storePercentNote,
} from '@/lib/coupons/store-percent-coupon';
import { getCouponByCode, type CouponRecord } from '@/lib/db/coupons';
import { getSupabaseAdmin } from '@/lib/supabase/client';

export const BLACK_FRIDAY_PROMO_CACHE_TAG = 'promo-black-friday';

export async function ensureBlackFridayCoupon(): Promise<CouponRecord> {
  const existing = await getCouponByCode(BLACK_FRIDAY_COUPON_CODE);
  if (existing) return existing;

  const now = new Date().toISOString();
  const payload = {
    id: BLACK_FRIDAY_COUPON_ID,
    code: BLACK_FRIDAY_COUPON_CODE,
    kind: 'public',
    discount_amount: BLACK_FRIDAY_DISCOUNT_CAP_MKD,
    min_order_amount: 0,
    starts_at: null,
    ends_at: null,
    max_redemptions_per_day: null,
    max_redemptions_total: null,
    active: false,
    issued_to_email: null,
    issued_from_order_id: null,
    note: storePercentNote(BLACK_FRIDAY_PERCENT),
    created_at: now,
  };

  const { data, error } = await getSupabaseAdmin()
    .from('coupons')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  return {
    id: data.id,
    code: data.code,
    kind: data.kind as CouponRecord['kind'],
    discountAmount: Number(data.discount_amount),
    minOrderAmount: Number(data.min_order_amount),
    startsAt: data.starts_at,
    endsAt: data.ends_at,
    maxRedemptionsPerDay: data.max_redemptions_per_day,
    maxRedemptionsTotal: data.max_redemptions_total,
    active: data.active,
    issuedToEmail: data.issued_to_email,
    issuedFromOrderId: data.issued_from_order_id,
    note: data.note,
    createdAt: data.created_at,
  };
}

async function readBlackFridayPromoActive(): Promise<boolean> {
  const coupon = await getCouponByCode(BLACK_FRIDAY_COUPON_CODE);
  if (!coupon) return false;
  if (!coupon.active) return false;
  const now = Date.now();
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) return false;
  if (coupon.endsAt && new Date(coupon.endsAt).getTime() < now) return false;
  return true;
}

export const getBlackFridayPromoActive = unstable_cache(
  readBlackFridayPromoActive,
  ['black-friday-promo-active'],
  { revalidate: 30, tags: [BLACK_FRIDAY_PROMO_CACHE_TAG] },
);