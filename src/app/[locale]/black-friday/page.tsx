import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildPageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/i18n/routing';
import { BlackFridayLanding } from '@/components/promo/BlackFridayLanding';
import { getBlackFridayPromoActive } from '@/lib/promo/black-friday';
import { BLACK_FRIDAY_LANDING_PATH } from '@/lib/coupons/store-percent-coupon';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'blackFridayPage' });

  return buildPageMetadata({
    locale: locale as Locale,
    title: `${t('metaTitle')} | Print 8`,
    description: t('metaDescription'),
    path: BLACK_FRIDAY_LANDING_PATH,
  });
}

export default async function BlackFridayPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const promoActive = await getBlackFridayPromoActive();

  return <BlackFridayLanding promoActive={promoActive} />;
}