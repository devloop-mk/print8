'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Gift } from 'lucide-react';
import type { ChristmasGiftSetPackTemplate } from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import {
  getChristmasGiftSetPackListPrice,
  getChristmasGiftSetPackPrice,
} from '@/lib/products/christmas-gift-set-pack-order';
import { buildChristmasGiftSetPackDetailUrl } from '@/lib/products/paths';
import { resolveStaticProductDesignTemplate } from '@/lib/products/resolve-product-design-template';
import { cn, formatPrice } from '@/lib/utils';
import {
  getCatalogWideItemClassName,
  useOptionalCatalogGrid,
} from '@/components/catalog/CatalogGrid';
import { Card } from '@/components/ui/Card';
import { ChristmasFamilyPackCoverImage } from '@/components/products/ChristmasFamilyPackCoverImage';

type ChristmasGiftSetPackCardProps = {
  pack: ChristmasGiftSetPackTemplate;
  initialDesigns?: Record<string, ProductDesignTemplate>;
  className?: string;
  spanGridColumns?: boolean;
};

function resolveDesign(
  designId: string,
  initialDesigns?: Record<string, ProductDesignTemplate>,
): ProductDesignTemplate | null {
  return (
    initialDesigns?.[designId] ?? resolveStaticProductDesignTemplate(designId)
  );
}

export function ChristmasGiftSetPackCard({
  pack,
  initialDesigns,
  className,
  spanGridColumns = true,
}: ChristmasGiftSetPackCardProps) {
  const t = useTranslations('products.christmasGiftSetPacks');
  const locale = useLocale();
  const grid = useOptionalCatalogGrid();

  const designs = pack.members
    .map((member) => resolveDesign(member.designId, initialDesigns))
    .filter((d): d is ProductDesignTemplate => d != null);

  if (designs.length !== 3) return null;

  const designTriple = designs as [
    ProductDesignTemplate,
    ProductDesignTemplate,
    ProductDesignTemplate,
  ];
  const listPrice = getChristmasGiftSetPackListPrice(pack, designTriple);
  const packPrice = getChristmasGiftSetPackPrice(pack, designTriple);
  const title = locale === 'mk' ? pack.titleMk : pack.titleEn;

  return (
    <Card
      className={cn(
        'group flex h-full flex-col overflow-hidden p-0 transition hover:border-brand-200 hover:shadow-md',
        spanGridColumns && getCatalogWideItemClassName(grid),
        className,
      )}
    >
      <Link
        href={buildChristmasGiftSetPackDetailUrl(pack.id)}
        className="flex flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
      >
        <ChristmasFamilyPackCoverImage src={pack.coverImage} alt={title} />

        <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#1a4a34]/10 px-2 py-0.5 text-[11px] font-medium text-[#1a4a34]">
            <Gift className="h-3 w-3" aria-hidden />
            {t('badge')}
          </span>
          <div>
            <p className="font-medium text-ink-900 group-hover:text-brand-700">
              {title}
            </p>
            <p className="mt-1 text-sm text-ink-500">{t('packIncludesShort')}</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-sm text-ink-400 line-through">
                {formatPrice(listPrice, locale)}
              </span>
              <span className="text-sm font-semibold text-brand-600">
                {formatPrice(packPrice, locale)}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                {t('discountBadge', { percent: pack.discountPercent })}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </Card>
  );
}