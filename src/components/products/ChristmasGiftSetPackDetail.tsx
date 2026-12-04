'use client';

import { useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { Gift, ShoppingCart } from 'lucide-react';
import { getChristmasGiftSetPackTemplate } from '@/lib/data/christmas-gift-set-pack';
import { products, type Product, type ProductDesignTemplate } from '@/lib/data/catalog';
import {
  getDesignApplicableColors,
  resolveDesignPreviewColor,
} from '@/lib/products/design-applicable-colors';
import { christmasGiftSetMemberOffersChoices } from '@/lib/products/christmas-gift-set-choices';
import { buildChristmasGiftSetPackCartPayload } from '@/lib/products/christmas-gift-set-cart';
import {
  getChristmasGiftSetPackListPrice,
  getChristmasGiftSetPackPrice,
} from '@/lib/products/christmas-gift-set-pack-order';
import { capturePreviewElement } from '@/lib/products/capture-preview';
import { PRODUCT_OFFERING_PATHS } from '@/lib/products/paths';
import { useMergedProductDesignTemplate } from '@/lib/products/use-merged-product-design-template';
import { formatPrice } from '@/lib/utils';
import { ArchiveBackLink } from '@/components/products/ArchiveBackLink';
import { DesignTemplatePreview } from '@/components/products/DesignTemplatePreview';
import { DesignColorPicker } from '@/components/products/DesignColorPicker';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCart } from '@/components/cart/CartProvider';
import { Reveal } from '@/components/motion/Reveal';
import { ChristmasFamilyPackCoverImage } from '@/components/products/ChristmasFamilyPackCoverImage';

export function ChristmasGiftSetPackDetail({
  packId,
  initialDesigns,
}: {
  packId: string;
  initialDesigns?: [
    ProductDesignTemplate,
    ProductDesignTemplate,
    ProductDesignTemplate,
  ];
}) {
  const t = useTranslations('products');
  const tdp = useTranslations('products.designPdp');
  const tg = useTranslations('products.christmasGiftSetPacks');
  const locale = useLocale();
  const router = useRouter();
  const { addItem } = useCart();

  const pack = getChristmasGiftSetPackTemplate(packId);
  const previewRefs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ] as const;

  const design0 = useMergedProductDesignTemplate(
    pack?.members[0]?.designId,
    initialDesigns?.[0] ?? null,
  );
  const design1 = useMergedProductDesignTemplate(
    pack?.members[1]?.designId,
    initialDesigns?.[1] ?? null,
  );
  const design2 = useMergedProductDesignTemplate(
    pack?.members[2]?.designId,
    initialDesigns?.[2] ?? null,
  );

  const memberProducts = useMemo(() => {
    if (!pack) return null;
    return pack.members.map((member) => {
      const product = products.find((p) => p.id === member.productId);
      if (!product) throw new Error(`Missing product ${member.productId}`);
      return product;
    });
  }, [pack]);

  const [colors, setColors] = useState<[string, string, string]>(() => {
    if (!pack) return ['#ffffff', '#ffffff', '#ffffff'];
    return [
      pack.members[0].recommendedColor,
      pack.members[1].recommendedColor,
      pack.members[2].recommendedColor,
    ];
  });

  const [sizes, setSizes] = useState<[string, string, string]>(() => {
    if (!memberProducts) return ['', '', ''];
    return [
      memberProducts[0].sizes?.[0] ?? '',
      memberProducts[1].sizes?.[0] ?? '',
      memberProducts[2].sizes?.[0] ?? '',
    ];
  });

  const [ordering, setOrdering] = useState(false);

  if (!pack || !memberProducts || !design0 || !design1 || !design2) {
    return <p>{t('detail.notFound')}</p>;
  }

  const designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate] =
    [design0, design1, design2];
  const title = locale === 'mk' ? pack.titleMk : pack.titleEn;
  const listPrice = getChristmasGiftSetPackListPrice(pack, designs);
  const packPrice = getChristmasGiftSetPackPrice(pack, designs);

  const memberChoiceFlags = pack.members.map((member, index) =>
    christmasGiftSetMemberOffersChoices(
      member,
      memberProducts[index],
      designs[index],
    ),
  );
  const hasConfigurableMember = memberChoiceFlags.some(Boolean);

  const previewColors = pack.members.map((member, index) =>
    resolveDesignPreviewColor(designs[index], memberProducts[index], colors[index]),
  ) as [string, string, string];

  async function handleAddPack() {
    if (!pack) return;

    setOrdering(true);
    try {
      const captured: [string | undefined, string | undefined, string | undefined] =
        [undefined, undefined, undefined];
      for (let i = 0; i < 3; i++) {
        if (
          !christmasGiftSetMemberOffersChoices(
            pack.members[i],
            memberProducts![i],
            designs[i],
          )
        ) {
          continue;
        }
        const node = previewRefs[i].current;
        if (node) captured[i] = await capturePreviewElement(node);
      }

      const cartItem = buildChristmasGiftSetPackCartPayload({
        pack,
        designs,
        memberColors: previewColors,
        memberSizes: sizes,
        packTitle: title,
        capturedPreviews: captured,
      });

      addItem(cartItem);
      router.push('/cart');
    } finally {
      setOrdering(false);
    }
  }

  return (
    <div className="space-y-10 pb-24 lg:pb-0">
      <ArchiveBackLink
        fallbackHref={PRODUCT_OFFERING_PATHS.christmasReadyDesigns}
        label={tdp('backToReadyDesigns')}
        className="hover:text-brand-600"
      />

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <Reveal>
          <ChristmasFamilyPackCoverImage
            src={pack.coverImage}
            alt={title}
            priority
            className="rounded-2xl border border-ink-100 shadow-sm"
          />
        </Reveal>

        <Reveal delay={100}>
          <div className="flex flex-col gap-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1a4a34]/10 px-2.5 py-0.5 text-xs font-medium text-[#1a4a34]">
                <Gift className="h-3.5 w-3.5" aria-hidden />
                {tg('badge')}
              </span>
              <h1 className="mt-3 text-3xl font-bold text-ink-900">{title}</h1>
              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="text-lg text-ink-400 line-through">
                  {formatPrice(listPrice, locale)}
                </span>
                <span className="text-2xl font-semibold text-brand-600">
                  {formatPrice(packPrice, locale)}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  {tg('discountBadge', { percent: pack.discountPercent })}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink-500">{tg('packIncludes')}</p>
            </div>

            {hasConfigurableMember ? (
              <p className="text-xs text-ink-500">{tg('previewNote')}</p>
            ) : null}

            <div className="rounded-xl border border-ink-100 bg-ink-50/90 px-4 py-3">
              <ul className="space-y-1.5 text-sm text-ink-600">
                {pack.members.map((member, index) => {
                  const label =
                    locale === 'mk' ? member.labelMk : member.labelEn;
                  const product = memberProducts[index];
                  const design = designs[index];
                  const isFixed = !memberChoiceFlags[index];
                  const applicable = getDesignApplicableColors(
                    design,
                    product,
                  );
                  const hasColorChoice = applicable.length > 1;
                  const hasSizeChoice =
                    member.role === 'bodysuit' &&
                    Boolean(product.sizes && product.sizes.length > 1);
                  const memberDetail = isFixed
                    ? tg('fixedMemberDesignFromCover')
                    : hasSizeChoice && hasColorChoice
                      ? tg('configurableMemberSizeAndColor')
                      : hasSizeChoice
                        ? tg('configurableMemberSize')
                        : hasColorChoice
                          ? tg('configurableMemberColor')
                          : tg('configurableMemberSize');
                  return (
                    <li key={member.role}>
                      <span className="font-semibold tabular-nums text-ink-800">
                        1×
                      </span>{' '}
                      <span className="font-medium text-ink-800">{label}</span>{' '}
                      <span className="text-ink-500">— {memberDetail}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-6">
              {pack.members.map((member, index) => {
                const product = memberProducts[index];
                if (
                  !christmasGiftSetMemberOffersChoices(
                    member,
                    product,
                    designs[index],
                  )
                ) {
                  return null;
                }
                const applicable = getDesignApplicableColors(designs[index], product);
                const memberLabel =
                  locale === 'mk' ? member.labelMk : member.labelEn;
                return (
                  <Card
                    key={member.role}
                    className="space-y-4 border-ink-100 p-4 sm:p-5"
                  >
                    <p className="text-base font-semibold text-ink-900">
                      {memberLabel}
                    </p>
                    {applicable.length > 1 ? (
                      <DesignColorPicker
                        colors={applicable}
                        value={previewColors[index]}
                        onChange={(value) => {
                          setColors((prev) => {
                            const next: [string, string, string] = [...prev];
                            next[index] = value;
                            return next;
                          });
                        }}
                        variant="default"
                        label={tg('memberColor')}
                      />
                    ) : null}
                    <div
                      ref={previewRefs[index]}
                      className="mx-auto w-full max-w-[14rem] sm:max-w-[16rem]"
                    >
                      <DesignTemplatePreview
                        product={product}
                        color={previewColors[index]}
                        design={designs[index]}
                        typeLabel={member.labelEn}
                        allowDrinkware3d={member.role === 'mug'}
                        mockupVariant="catalog-card"
                        className="w-full rounded-xl border border-ink-100 bg-ink-50/50 shadow-none"
                      />
                    </div>
                    {product.sizes && member.role === 'bodysuit' ? (
                      <div>
                        <label className="mb-2 block text-sm font-medium text-ink-700">
                          {t('customizer.selectSize')}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {product.sizes.map((value) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() =>
                                setSizes((prev) => {
                                  const next: [string, string, string] = [...prev];
                                  next[index] = value;
                                  return next;
                                })
                              }
                              className={`min-h-10 min-w-10 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                                sizes[index] === value
                                  ? 'bg-brand-600 text-white'
                                  : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
                              }`}
                            >
                              {value}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Card>
                );
              })}
            </div>

            <Button
              type="button"
              size="lg"
              className="gap-2"
              disabled={ordering}
              onClick={() => void handleAddPack()}
            >
              <ShoppingCart className="h-5 w-5" />
              {ordering ? tg('adding') : tg('addPack')}
            </Button>
          </div>
        </Reveal>
      </div>
    </div>
  );
}