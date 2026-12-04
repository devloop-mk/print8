'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Snowflake } from 'lucide-react';
import { ProductDesignCatalogCard } from '@/components/products/ProductDesignCatalogCard';
import { DesignTemplatePreview } from '@/components/products/DesignTemplatePreview';
import { ArchiveBackLink } from '@/components/products/ArchiveBackLink';
import {
  CatalogGridLayout,
  getCatalogItemClassName,
  getCatalogWideItemClassName,
  useOptionalCatalogGrid,
} from '@/components/catalog/CatalogGrid';
import { Reveal } from '@/components/motion/Reveal';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  resolveDesignProduct,
  type ProductDesignCatalogEntry,
} from '@/lib/products/design-catalog';
import {
  CHRISTMAS_BODYSUIT_ARCHIVE_PREVIEW_COUNT,
  CHRISTMAS_FAMILY_PACK_MOBILE_PREVIEW_COUNT,
  CHRISTMAS_GIFT_SET_PACK_MOBILE_PREVIEW_COUNT,
  groupChristmasCatalogEntries,
} from '@/lib/products/christmas-designs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { Button } from '@/components/ui/Button';
import type { ChristmasFamilyPackTemplate } from '@/lib/data/christmas-family-pack';
import type { ChristmasGiftSetPackTemplate } from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { ChristmasFamilyPackCard } from '@/components/products/ChristmasFamilyPackCard';
import { ChristmasGiftSetPackCard } from '@/components/products/ChristmasGiftSetPackCard';
import { getProductDesignDisplayName } from '@/lib/products/design-display-name';
import { PRODUCT_OFFERING_PATHS } from '@/lib/products/paths';
import { cn } from '@/lib/utils';

const heroPreviewFrameClass =
  'rounded-none border-0 bg-transparent shadow-none';

/** Grid column span must live on the grid’s direct child (not inside the card). */
function CatalogGridReveal({
  children,
  wide = false,
  className,
  delay = 0,
  y = 18,
  duration = 520,
}: {
  children: ReactNode;
  wide?: boolean;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
}) {
  const grid = useOptionalCatalogGrid();
  return (
    <Reveal
      delay={delay}
      y={y}
      duration={duration}
      className={cn(
        'h-full min-w-0',
        wide ? getCatalogWideItemClassName(grid) : getCatalogItemClassName(grid),
        className,
      )}
    >
      {children}
    </Reveal>
  );
}

function ChristmasHeroBodysuit({
  entry,
}: {
  entry: ProductDesignCatalogEntry;
}) {
  const locale = useLocale() as 'mk' | 'en';
  const { product } = resolveDesignProduct(entry, 'all');
  const name = getProductDesignDisplayName(entry.design, locale);

  return (
    <DesignTemplatePreview
      product={product}
      color="#ffffff"
      design={entry.design}
      typeLabel={name}
      className={heroPreviewFrameClass}
      allowDrinkware3d={false}
    />
  );
}

export function ChristmasDesignsArchive({
  entries,
  familyPacks = [],
  familyPackDesigns = {},
  giftSetPacks = [],
  giftSetPackDesigns = {},
}: {
  entries: ProductDesignCatalogEntry[];
  familyPacks?: ChristmasFamilyPackTemplate[];
  familyPackDesigns?: Record<string, ProductDesignTemplate>;
  giftSetPacks?: ChristmasGiftSetPackTemplate[];
  giftSetPackDesigns?: Record<string, ProductDesignTemplate>;
}) {
  const t = useTranslations('products.christmasArchive');
  const types = useTranslations('products.typesPlural');
  const reducedMotion = useReducedMotion();
  const groups = groupChristmasCatalogEntries(entries);
  const [bodysuitsExpanded, setBodysuitsExpanded] = useState(false);
  const [familyPacksExpanded, setFamilyPacksExpanded] = useState(false);
  const [giftSetPacksExpanded, setGiftSetPacksExpanded] = useState(false);
  const isSmUp = useMediaQuery('(min-width: 640px)');

  const scrollToChristmasDesigns = useCallback(() => {
    document.getElementById('christmas-all-designs')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const collapseFamilyPacksOnMobile =
    !isSmUp && familyPacks.length > CHRISTMAS_FAMILY_PACK_MOBILE_PREVIEW_COUNT;
  const visibleFamilyPacks =
    collapseFamilyPacksOnMobile && !familyPacksExpanded
      ? familyPacks.slice(0, CHRISTMAS_FAMILY_PACK_MOBILE_PREVIEW_COUNT)
      : familyPacks;

  const collapseGiftSetPacksOnMobile =
    !isSmUp && giftSetPacks.length > CHRISTMAS_GIFT_SET_PACK_MOBILE_PREVIEW_COUNT;
  const visibleGiftSetPacks =
    collapseGiftSetPacksOnMobile && !giftSetPacksExpanded
      ? giftSetPacks.slice(0, CHRISTMAS_GIFT_SET_PACK_MOBILE_PREVIEW_COUNT)
      : giftSetPacks;
  const featured = [
    entries.find((entry) => entry.design.productTypes[0] === 'bodysuit'),
    entries.find((entry) => entry.design.productTypes[0] === 'hoodie'),
    entries.find((entry) => entry.design.productTypes[0] === 'mug'),
  ].filter((entry): entry is ProductDesignCatalogEntry => entry != null);

  return (
    <div className="w-full min-w-0">
      <section
        className="relative overflow-hidden border-b border-[#1a4a34]"
        style={{
          background:
            'linear-gradient(165deg, #10281c 0%, #1a3d2b 48%, #4a1e24 100%)',
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 24%, rgba(255,255,255,0.5) 0 1.5px, transparent 2px), radial-gradient(circle at 80% 18%, rgba(255,255,255,0.4) 0 1px, transparent 1.6px), radial-gradient(circle at 64% 70%, rgba(255,255,255,0.35) 0 1.5px, transparent 2px), radial-gradient(circle at 28% 78%, rgba(232,196,114,0.16) 0 70px, transparent 71px)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-8 text-white sm:px-6 sm:pb-14 sm:pt-10 lg:px-8">
          <ArchiveBackLink
            fallbackHref={PRODUCT_OFFERING_PATHS.readyDesigns}
            label={t('back')}
            className="text-white/80 hover:text-white"
          />

          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f3d48a]">
                <Snowflake className="h-3.5 w-3.5" aria-hidden />
                {t('eyebrow')}
              </p>
              <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                {t('title')}
              </h1>
            </div>

            {featured.length > 0 ? (
              <div className="grid grid-cols-3 items-end gap-1 sm:gap-2">
                {featured.map((entry, index) => (
                  <div
                    key={entry.design.id}
                    className={cn(
                      'overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-20px_rgba(0,0,0,0.65)]',
                      index === 1 && '-translate-y-2',
                    )}
                  >
                    <ChristmasHeroBodysuit entry={entry} />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {familyPacks.length > 0 ? (
          <section
            id="christmas-family-packs"
            className="mb-12 scroll-mt-[calc(var(--site-sticky-top-offset)+0.75rem)] sm:mb-14"
          >
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {t('packsTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-600 sm:text-base">{t('packsSubtitle')}</p>
            {collapseFamilyPacksOnMobile && familyPacksExpanded ? (
              <div className="mt-4 sm:hidden">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto px-0 text-brand-700 hover:bg-transparent hover:text-brand-800"
                  onClick={() => {
                    setFamilyPacksExpanded(false);
                    scrollToChristmasDesigns();
                  }}
                >
                  {t('backToAllChristmasDesigns')}
                </Button>
              </div>
            ) : null}
            <CatalogGridLayout
              defaultMobileColumns={1}
              defaultDesktopColumns={3}
              mobileColumnToggle={false}
              desktopColumnToggle={false}
              className="mt-6"
            >
              {visibleFamilyPacks.map((pack, index) => (
                <CatalogGridReveal
                  key={pack.id}
                  delay={reducedMotion ? 0 : Math.min(index * 50, 200)}
                >
                  <ChristmasFamilyPackCard
                    pack={pack}
                    initialDesigns={familyPackDesigns}
                    spanGridColumns={false}
                  />
                </CatalogGridReveal>
              ))}
              {collapseFamilyPacksOnMobile ? (
                <div className="col-span-full flex flex-col items-stretch gap-2 pt-2 sm:hidden">
                  {!familyPacksExpanded ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFamilyPacksExpanded(true)}
                    >
                      {t('seeAllFamilyPacks', { count: familyPacks.length })}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFamilyPacksExpanded(false)}
                    >
                      {t('showFewerFamilyPacks')}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={scrollToChristmasDesigns}
                  >
                    {t('jumpToAllChristmasDesigns')}
                  </Button>
                </div>
              ) : null}
            </CatalogGridLayout>
          </section>
        ) : null}

        {giftSetPacks.length > 0 ? (
          <section
            id="christmas-gift-set-packs"
            className="mb-12 scroll-mt-[calc(var(--site-sticky-top-offset)+0.75rem)] sm:mb-14"
          >
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {t('giftSetsTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-600 sm:text-base">
              {t('giftSetsSubtitle')}
            </p>
            {collapseGiftSetPacksOnMobile && giftSetPacksExpanded ? (
              <div className="mt-4 sm:hidden">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto px-0 text-brand-700 hover:bg-transparent hover:text-brand-800"
                  onClick={() => {
                    setGiftSetPacksExpanded(false);
                    scrollToChristmasDesigns();
                  }}
                >
                  {t('backToAllChristmasDesigns')}
                </Button>
              </div>
            ) : null}
            <CatalogGridLayout
              defaultMobileColumns={1}
              defaultDesktopColumns={3}
              mobileColumnToggle={false}
              desktopColumnToggle={false}
              className="mt-6"
            >
              {visibleGiftSetPacks.map((pack, index) => (
                <CatalogGridReveal
                  key={pack.id}
                  delay={reducedMotion ? 0 : Math.min(index * 50, 200)}
                >
                  <ChristmasGiftSetPackCard
                    pack={pack}
                    initialDesigns={giftSetPackDesigns}
                    spanGridColumns={false}
                  />
                </CatalogGridReveal>
              ))}
              {collapseGiftSetPacksOnMobile ? (
                <div className="col-span-full flex flex-col items-stretch gap-2 pt-2 sm:hidden">
                  {!giftSetPacksExpanded ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setGiftSetPacksExpanded(true)}
                    >
                      {t('seeAllGiftSets', { count: giftSetPacks.length })}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setGiftSetPacksExpanded(false)}
                    >
                      {t('showFewerGiftSets')}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={scrollToChristmasDesigns}
                  >
                    {t('jumpToAllChristmasDesigns')}
                  </Button>
                </div>
              ) : null}
            </CatalogGridLayout>
          </section>
        ) : null}

        <div
          id="christmas-all-designs"
          className="mb-6 scroll-mt-[calc(var(--site-sticky-top-offset)+0.75rem)] sm:mb-8"
        >
          <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
            {t('gridTitle')}
          </h2>
          <p className="mt-1 text-sm text-ink-600 sm:text-base">
            {t('resultsCount', { count: entries.length })}
          </p>
        </div>

        <CatalogGridLayout defaultMobileColumns={1} defaultDesktopColumns={4}>
          {groups.map((group, groupIndex) => {
            const bodysuitLimit = CHRISTMAS_BODYSUIT_ARCHIVE_PREVIEW_COUNT;
            const collapseBodysuits =
              group.type === 'bodysuit' && group.entries.length > bodysuitLimit;
            const visibleEntries =
              collapseBodysuits && !bodysuitsExpanded
                ? group.entries.slice(0, bodysuitLimit)
                : group.entries;

            return (
            <div key={group.type} className="contents">
              <h3
                className={cn(
                  'col-span-full font-display text-xl font-bold text-ink-900',
                  groupIndex > 0 && 'mt-8',
                )}
              >
                {types(group.type)}
              </h3>
              {visibleEntries.map((entry, index) => (
                <CatalogGridReveal
                  key={entry.design.id}
                  delay={reducedMotion ? 0 : Math.min(index * 40, 280)}
                >
                  <ProductDesignCatalogCard
                    entry={entry}
                    colorFilter="all"
                    preferredProductId={entry.products[0]?.id}
                    preferredProductType={group.type}
                    orderButtonClassName="border-[#143024] bg-[#1a4a34] bg-none from-transparent to-transparent text-white hover:border-[#10281c] hover:bg-[#10281c] hover:from-transparent hover:to-transparent focus-visible:outline-[#1a4a34]"
                  />
                </CatalogGridReveal>
              ))}
              {collapseBodysuits ? (
                <div className="col-span-full flex justify-center pt-2">
                  {!bodysuitsExpanded ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setBodysuitsExpanded(true)}
                    >
                      {t('seeAllBodysuitDesigns', {
                        count: group.entries.length,
                      })}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setBodysuitsExpanded(false)}
                    >
                      {t('showFewerBodysuitDesigns')}
                    </Button>
                  )}
                </div>
              ) : null}
            </div>
            );
          })}
        </CatalogGridLayout>

        <p className="mt-10 text-center text-sm text-ink-500">
          {t('footerHint')}{' '}
          <Link
            href={PRODUCT_OFFERING_PATHS.readyDesigns}
            className="font-semibold text-brand-700 hover:underline"
          >
            {t('footerLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}
