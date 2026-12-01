import { BLACK_FRIDAY_LANDING_PATH } from '@/lib/coupons/store-percent-coupon';

const HIDDEN_PREFIXES = [
  '/admin',
  '/checkout',
  '/catalog',
  BLACK_FRIDAY_LANDING_PATH,
] as const;

export function shouldHidePromoRibbon(pathname: string): boolean {
  for (const base of HIDDEN_PREFIXES) {
    if (pathname === base || pathname.startsWith(`${base}/`)) {
      return true;
    }
  }
  return false;
}