'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { Users, ShoppingCart } from 'lucide-react';
import { getChristmasFamilyPackTemplate } from '@/lib/data/christmas-family-pack';
import type { ChristmasFamilyNameFieldKey } from '@/lib/data/christmas-family-pack';
import { products, type ProductDesignTemplate } from '@/lib/data/catalog';
import {
  getDesignApplicableColors,
  resolveDesignPreviewColor,
} from '@/lib/products/design-applicable-colors';
import {
  buildChristmasFamilyPackCartPayload,
  christmasFamilyCartStateToForm,
  getChristmasFamilyStateFromCartItem,
} from '@/lib/products/christmas-family-cart';
import {
  getChristmasFamilyPackListPrice,
  getChristmasFamilyPackPrice,
} from '@/lib/products/christmas-family-pack-order';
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

export function ChristmasFamilyPackDetail({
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
  const tf = useTranslations('products.christmasFamilyPacks');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCartItemId = searchParams.get('edit');
  const { addItem, updateItem, items: cartItems, hydrated: cartHydrated } =
    useCart();

  const pack = getChristmasFamilyPackTemplate(packId);
  const previewRefs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ] as const;
  const namesSectionRef = useRef<HTMLDivElement>(null);
  const nameFieldRefs = useRef<
    Partial<Record<ChristmasFamilyNameFieldKey, HTMLInputElement | null>>
  >({});

  const staticDesign0 = initialDesigns?.[0] ?? null;
  const staticDesign1 = initialDesigns?.[1] ?? null;
  const staticDesign2 = initialDesigns?.[2] ?? null;

  const design0 = useMergedProductDesignTemplate(
    pack?.members[0]?.designId,
    staticDesign0,
  );
  const design1 = useMergedProductDesignTemplate(
    pack?.members[1]?.designId,
    staticDesign1,
  );
  const design2 = useMergedProductDesignTemplate(
    pack?.members[2]?.designId,
    staticDesign2,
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

  const [names, setNames] = useState<Record<ChristmasFamilyNameFieldKey, string>>({
    dadName: '',
    momName: '',
    babyName: '',
  });
  const [nameError, setNameError] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [cartFormHydrated, setCartFormHydrated] = useState(false);

  useEffect(() => {
    if (!cartHydrated || cartFormHydrated || !editCartItemId || !pack) return;

    const item = cartItems.find((cartItem) => cartItem.id === editCartItemId);
    const state = item ? getChristmasFamilyStateFromCartItem(item) : null;
    if (!state || state.packId !== pack.id) {
      setCartFormHydrated(true);
      return;
    }

    const form = christmasFamilyCartStateToForm(state);
    setColors(form.colors);
    setSizes(form.sizes);
    setNames(form.names);
    setCartFormHydrated(true);
  }, [cartHydrated, cartFormHydrated, cartItems, editCartItemId, pack]);

  if (!pack || !memberProducts || !design0 || !design1 || !design2) {
    return <p>{t('detail.notFound')}</p>;
  }

  const designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate] = [
    design0,
    design1,
    design2,
  ];
  const title = locale === 'mk' ? pack.titleMk : pack.titleEn;
  const listPrice = getChristmasFamilyPackListPrice(pack, designs);
  const packPrice = getChristmasFamilyPackPrice(pack, designs);

  const previewColors = pack.members.map((member, index) =>
    resolveDesignPreviewColor(designs[index], memberProducts[index], colors[index]),
  ) as [string, string, string];

  function labelForField(key: ChristmasFamilyNameFieldKey): string {
    if (key === 'dadName') return tf('nameDad');
    if (key === 'momName') return tf('nameMom');
    return tf('nameBaby');
  }

  function firstMissingNameField(): ChristmasFamilyNameFieldKey | null {
    for (const key of pack!.nameFields) {
      if (!names[key]?.trim()) {
        setNameError(tf('nameRequired', { field: labelForField(key) }));
        return key;
      }
    }
    setNameError(null);
    return null;
  }

  function scrollToNameField(key: ChristmasFamilyNameFieldKey) {
    const input = nameFieldRefs.current[key];
    const target = input ?? namesSectionRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.requestAnimationFrame(() => {
      input?.focus({ preventScroll: true });
    });
  }

  async function handleAddPack() {
    if (!pack) return;
    const missingName = firstMissingNameField();
    if (missingName) {
      scrollToNameField(missingName);
      return;
    }

    setOrdering(true);
    try {
      const captured: [string | undefined, string | undefined, string | undefined] =
        [undefined, undefined, undefined];
      for (let i = 0; i < 3; i++) {
        const node = previewRefs[i].current;
        if (node) captured[i] = await capturePreviewElement(node);
      }

      const cartItem = buildChristmasFamilyPackCartPayload({
        pack,
        designs,
        memberColors: previewColors,
        memberSizes: sizes,
        names,
        packTitle: title,
        capturedPreviews: captured,
      });

      if (editCartItemId) {
        updateItem(editCartItemId, cartItem);
      } else {
        addItem(cartItem);
      }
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
          <div className="space-y-4">
            <ChristmasFamilyPackCoverImage
              src={pack.coverImage}
              alt={title}
              priority
              className="rounded-2xl border border-ink-100 shadow-sm"
            />
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="flex flex-col gap-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1a4a34]/10 px-2.5 py-0.5 text-xs font-medium text-[#1a4a34]">
                <Users className="h-3.5 w-3.5" aria-hidden />
                {tf('badge')}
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
                  {tf('discountBadge', { percent: pack.discountPercent })}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink-500">{tf('packIncludes')}</p>
            </div>

            {pack.nameFields.length > 0 ? (
              <div
                ref={namesSectionRef}
                className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/50 p-4 scroll-mt-24"
              >
                <p className="text-sm font-semibold text-ink-800">{tf('namesHeading')}</p>
                <p className="text-xs text-ink-500">{tf('namesHint')}</p>
                {pack.nameFields.map((key) => (
                  <div key={key}>
                    <label className="mb-1 block text-sm font-medium text-ink-700">
                      {labelForField(key)}
                    </label>
                    <input
                      ref={(el) => {
                        nameFieldRefs.current[key] = el;
                      }}
                      type="text"
                      value={names[key]}
                      onChange={(e) => {
                        setNames((prev) => ({ ...prev, [key]: e.target.value }));
                        if (nameError) setNameError(null);
                      }}
                      className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
                      autoComplete="name"
                      aria-invalid={Boolean(nameError && !names[key]?.trim())}
                    />
                  </div>
                ))}
                {nameError ? (
                  <p className="text-sm text-red-600" role="alert">
                    {nameError}
                  </p>
                ) : null}
              </div>
            ) : null}

            <p className="text-xs text-ink-500">{tf('previewNote')}</p>

            <div className="space-y-6">
              {pack.members.map((member, index) => {
                const product = memberProducts[index];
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
                        label={tf('memberColor')}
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
                        allowDrinkware3d={false}
                        mockupVariant="catalog-card"
                        className="w-full rounded-xl border border-ink-100 bg-ink-50/50 shadow-none"
                      />
                    </div>
                    {product.sizes && product.sizes.length > 0 ? (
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
              {ordering
                ? tf('adding')
                : editCartItemId
                  ? tf('updatePack')
                  : tf('addPack')}
            </Button>
          </div>
        </Reveal>
      </div>
    </div>
  );
}