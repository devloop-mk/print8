import { ChristmasGiftSetPackDetail } from '@/components/products/ChristmasGiftSetPackDetail';
import { getChristmasGiftSetPackTemplate } from '@/lib/data/christmas-gift-set-pack';
import { resolveChristmasGiftSetPackDesigns } from '@/lib/products/christmas-gift-set-pack-resolved';
import { buildChristmasGiftSetPackDetailUrl } from '@/lib/products/paths';
import { buildPageMetadata, buildOgImageUrl } from '@/lib/seo/metadata';
import type { Locale } from '@/i18n/routing';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; packId: string }>;
}): Promise<Metadata> {
  const { locale, packId } = await params;
  const pack = getChristmasGiftSetPackTemplate(packId);
  if (!pack) notFound();

  const title = locale === 'mk' ? pack.titleMk : pack.titleEn;
  const tm = await getTranslations({ locale, namespace: 'metadata' });

  return buildPageMetadata({
    locale: locale as Locale,
    title: `${title} | Print 8`,
    description: title,
    path: buildChristmasGiftSetPackDetailUrl(packId),
    image: buildOgImageUrl({
      locale: locale as Locale,
      title,
      description: title,
      badge: tm('badges.products'),
    }),
  });
}

export default async function ChristmasGiftSetPackPage({
  params,
}: {
  params: Promise<{ locale: string; packId: string }>;
}) {
  const { packId } = await params;

  if (!getChristmasGiftSetPackTemplate(packId)) {
    notFound();
  }

  const resolved = await resolveChristmasGiftSetPackDesigns(packId);
  if (!resolved) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <ChristmasGiftSetPackDetail
        packId={packId}
        initialDesigns={resolved.designs}
      />
    </div>
  );
}