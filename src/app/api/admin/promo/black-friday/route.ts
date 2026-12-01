import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import {
  BLACK_FRIDAY_PERCENT,
  BLACK_FRIDAY_COUPON_CODE,
} from '@/lib/coupons/store-percent-coupon';
import { updateCoupon } from '@/lib/db/coupons';
import {
  BLACK_FRIDAY_PROMO_CACHE_TAG,
  ensureBlackFridayCoupon,
} from '@/lib/promo/black-friday';

const patchSchema = z.object({
  active: z.boolean(),
});

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const coupon = await ensureBlackFridayCoupon();
    return NextResponse.json({
      code: BLACK_FRIDAY_COUPON_CODE,
      percent: BLACK_FRIDAY_PERCENT,
      active: coupon.active,
      couponId: coupon.id,
    });
  } catch (err) {
    console.error('[admin/promo/black-friday] GET failed', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load Black Friday promo' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const coupon = await ensureBlackFridayCoupon();
    const updated = await updateCoupon(coupon.id, { active: parsed.data.active });
    revalidateTag(BLACK_FRIDAY_PROMO_CACHE_TAG, 'max');

    return NextResponse.json({
      ok: true,
      code: BLACK_FRIDAY_COUPON_CODE,
      percent: BLACK_FRIDAY_PERCENT,
      active: updated.active,
    });
  } catch (err) {
    console.error('[admin/promo/black-friday] PATCH failed', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update Black Friday promo' },
      { status: 500 },
    );
  }
}