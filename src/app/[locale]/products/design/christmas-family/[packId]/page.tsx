import { ChristmasFamilyPackDetail } from '@/components/products/ChristmasFamilyPackDetail';
import { getChristmasFamilyPackTemplate } from '@/lib/data/christmas-family-pack';
import { resolveChristmasFamilyPackDesigns } from '@/lib/products/christmas-family-pack-resolved';
import { buildChristmasFamilyPackDetailUrl } from '@/lib/products/paths';
import { buildPageMetadata, buildOgImageUrl } from '@/lib/seo/metadata';
import type { Locale } from '@/i18n/routing';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; packId: string }>;
}): Promise<Metadata> {
  const { locale, packId } = await params;
  const pack = getChristmasFamilyPackTemplate(packId);
  if (!pack) notFound();

  const title = locale === 'mk' ? pack.titleMk : pack.titleEn;
  const tm = await getTranslations({ locale, namespace: 'metadata' });

  return buildPageMetadata({
    locale: locale as Locale,
    title: `${title} | Print 8`,
    description: title,
    path: buildChristmasFamilyPackDetailUrl(packId),
    image: buildOgImageUrl({
      locale: locale as Locale,
      title,
      description: title,
      badge: tm('badges.products'),
    }),
  });
}

export default async function ChristmasFamilyPackPage({
  params,
}: {
  params: Promise<{ locale: string; packId: string }>;
}) {
  const { packId } = await params;

  if (!getChristmasFamilyPackTemplate(packId)) {
    notFound();
  }

  const resolved = await resolveChristmasFamilyPackDesigns(packId);
  if (!resolved) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<p className="text-ink-500">…</p>}>
        <ChristmasFamilyPackDetail
          packId={packId}
          initialDesigns={resolved.designs}
        />
      </Suspense>
    </div>
  );
}