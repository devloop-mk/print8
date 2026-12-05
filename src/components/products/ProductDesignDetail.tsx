'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import {
  isImageDesignTemplate,
  isOverlayDesignTemplate,
  isTextDesignTemplate,
  productTypes,
  type ProductDesignTemplate,
  type ProductSide,
  type ProductType,
} from '@/lib/data/catalog';
import { getCouplePackPartnerDesign } from '@/lib/data/couple-pack';
import { getDesignSides, isDualSidedDesign } from '@/lib/products/design-sides';
import { useMergedProductDesignTemplate } from '@/lib/products/use-merged-product-design-template';
import { resolveProductDesignDisplayName } from '@/lib/products/design-display-name';
import {
  getDesignApplicableColors,
  resolveDesignPreviewColor,
} from '@/lib/products/design-applicable-colors';
import {
  getDesignApplicableFits,
  inferGarmentFitFromPath,
  parseGarmentFitParam,
  resolveDesignProduct,
  resolveDesignProductType,
  type GarmentFit,
} from '@/lib/products/garment-fit';
import { inferProductIdFromReturnTo } from '@/lib/products/paths';
import { isUploadOnlyProduct } from '@/lib/products/upload-only-products';
import {
  buildPremadeDesignCartPayload,
  getPremadeDesignUnitPrice,
  getPremadePrintPackage,
} from '@/lib/products/premade-design-order';
import { isTshirtProduct } from '@/lib/products/tshirt-print-pricing';
import { isHoodieProduct } from '@/lib/products/hoodie-catalog';
import { ProductSalePrice } from '@/components/products/ProductSalePrice';
import { capturePreviewElement } from '@/lib/products/capture-preview';
import {
  buildCouplePackDetailUrl,
  buildCustomizerUrl,
  sanitizeReturnTo,
} from '@/lib/products/paths';
import { normalizeProductTypeRoute } from '@/lib/products/drinkware-type-groups';
import { productTypeHref } from '@/lib/products/product-nav';
import { getProductSpecs } from '@/lib/products/product-specs';
import { cn, formatPrice } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArchiveBackLink } from '@/components/products/ArchiveBackLink';
import { DesignTemplatePreview } from '@/components/products/DesignTemplatePreview';
import { DesignColorPicker } from '@/components/products/DesignColorPicker';
import { BodysuitStyleSelector } from '@/components/products/BodysuitStyleSelector';
import { GarmentFitSelector } from '@/components/products/GarmentFitSelector';
import {
  getDesignBodysuitProductOptions,
  isBodysuitProduct,
} from '@/lib/products/bodysuit-catalog';
import { useCart } from '@/components/cart/CartProvider';
import { Reveal } from '@/components/motion/Reveal';
import { getProductCatalogLabel } from '@/lib/cart/product-cart';
import { Heart, Leaf, Palette, ShoppingCart, Sparkles, Upload } from 'lucide-react';

export function ProductDesignDetail({
  designId,
  initialDesign,
}: {
  designId: string;
  /** Server-resolved merged template (admin overrides applied). */
  initialDesign?: ProductDesignTemplate | null;
}) {
  const t = useTranslations('products');
  const td = useTranslations('products.detail');
  const tdp = useTranslations('products.designPdp');
  const tp = useTranslations('products.types');
  const tTypesPlural = useTranslations('products.typesPlural');
  const tCustomizer = useTranslations('products.customizer');
  const ti = useTranslations('products.items');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { addItem } = useCart();
  const previewRef = useRef<HTMLDivElement>(null);
  const [ordering, setOrdering] = useState(false);

  const mergedDesign = useMergedProductDesignTemplate(designId, initialDesign);

  const preferredProductType = useMemo((): ProductType | undefined => {
    const raw = searchParams.get('type');
    if (!raw) return undefined;
    if (!(productTypes as readonly string[]).includes(raw)) return undefined;
    return raw as ProductType;
  }, [searchParams]);

  const preferredFit = useMemo((): GarmentFit | undefined => {
    const fromQuery = parseGarmentFitParam(searchParams.get('fit'));
    if (fromQuery) return fromQuery;
    return inferGarmentFitFromPath(searchParams.get('returnTo')) ?? undefined;
  }, [searchParams]);

  const preferredProductId = useMemo(
    () => inferProductIdFromReturnTo(searchParams.get('returnTo')),
    [searchParams],
  );

  const resolved = useMemo(() => {
    const coupleMatch = getCouplePackPartnerDesign(designId);
    // Prefer merged (admin) template; fall back to static couple partner design.
    const effectiveDesign = mergedDesign ?? coupleMatch?.design ?? null;
    if (!effectiveDesign) return null;

    const productType = resolveDesignProductType(
      effectiveDesign,
      preferredProductType,
    );
    const applicableFits =
      productType === 't-shirt'
        ? getDesignApplicableFits(effectiveDesign, preferredFit)
        : [];
    const initialFit =
      preferredFit && applicableFits.includes(preferredFit)
        ? preferredFit
        : (applicableFits[0] ?? 'unisex');
    const product = resolveDesignProduct(
      effectiveDesign,
      initialFit,
      preferredProductType,
      preferredProductId ?? undefined,
    );
    return {
      design: effectiveDesign,
      product,
      couplePack: coupleMatch?.pack ?? null,
      applicableFits,
      initialFit,
      preferredProductType,
      preferredProductId,
    };
  }, [designId, mergedDesign, preferredFit, preferredProductType, preferredProductId]);

  const [garmentFit, setGarmentFit] = useState<GarmentFit>(
    () => resolved?.initialFit ?? 'unisex',
  );
  const bodysuitOptions = useMemo(
    () => (resolved ? getDesignBodysuitProductOptions(resolved.design) : []),
    [resolved],
  );

  const baseProduct = useMemo(() => {
    if (!resolved) return null;
    return resolveDesignProduct(
      resolved.design,
      garmentFit,
      resolved.preferredProductType,
      resolved.preferredProductId ?? undefined,
    );
  }, [resolved, garmentFit]);

  const [bodysuitProductId, setBodysuitProductId] = useState('');

  useEffect(() => {
    if (!baseProduct || baseProduct.type !== 'bodysuit') return;
    if (bodysuitOptions.length === 0) return;
    const stillValid = bodysuitOptions.some((item) => item.id === bodysuitProductId);
    if (!stillValid) setBodysuitProductId(baseProduct.id);
  }, [baseProduct, bodysuitOptions, bodysuitProductId]);

  const product = useMemo(() => {
    if (!baseProduct) return null;
    if (
      baseProduct.type !== 'bodysuit' ||
      bodysuitOptions.length <= 1 ||
      !bodysuitProductId
    ) {
      return baseProduct;
    }
    return (
      bodysuitOptions.find((item) => item.id === bodysuitProductId) ?? baseProduct
    );
  }, [baseProduct, bodysuitOptions, bodysuitProductId]);

  const [color, setColor] = useState(() => {
    if (!resolved) return '#c5ccd6';
    return resolveDesignPreviewColor(resolved.design, resolved.product);
  });
  const [size, setSize] = useState(
    () => product?.sizes?.[0] ?? resolved?.product.sizes?.[0] ?? '',
  );

  // Keep fit/color/size aligned when landing with ?type=hoodie (or switching types).
  useEffect(() => {
    if (!resolved) return;
    setGarmentFit(resolved.initialFit);
    setColor(resolveDesignPreviewColor(resolved.design, resolved.product));
    setSize(resolved.product.sizes?.[0] ?? '');
  }, [resolved]);

  const [previewSide, setPreviewSide] = useState<ProductSide>(
    () => resolved?.design.defaultSide ?? 'front',
  );
  useEffect(() => {
    setPreviewSide(resolved?.design.defaultSide ?? 'front');
  }, [resolved?.design.id]);

  useEffect(() => {
    if (!product) return;
    const params = new URLSearchParams(searchParams.toString());
    let changed = false;
    const typeParam = params.get('type');
    if (typeParam && typeParam !== product.type) {
      params.set('type', product.type);
      changed = true;
    }
    if (product.type === 't-shirt') {
      if (product.fit && params.get('fit') && params.get('fit') !== product.fit) {
        params.set('fit', product.fit);
        changed = true;
      }
    } else if (params.has('fit')) {
      params.delete('fit');
      changed = true;
    }
    if (!changed) return;
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, product, router, searchParams]);

  if (!resolved || !product) {
    return <p>{td('notFound')}</p>;
  }

  const { design, applicableFits, couplePack } = resolved;
  const designSides = getDesignSides(design);
  const isDualSided = isDualSidedDesign(design);
  const activePreviewSide = isDualSided ? previewSide : design.defaultSide;
  const displayName = resolveProductDesignDisplayName(design, locale as 'mk' | 'en', t);
  const couplePackTitle = couplePack
    ? locale === 'mk'
      ? couplePack.titleMk
      : couplePack.titleEn
    : null;
  const applicableColors = getDesignApplicableColors(design, product);
  const previewColor = resolveDesignPreviewColor(design, product, color);
  const specs = getProductSpecs(product.type);
  const fitLabelKey =
    product.fit === 'women'
      ? 'fittedWomenFit'
      : product.fit === 'kids'
        ? 'kidsFit'
        : specs?.fitKey ?? 'regularFit';
  const canQuickOrder =
    isImageDesignTemplate(design) || isOverlayDesignTemplate(design);

  function handleGarmentFitChange(nextFit: GarmentFit) {
    setGarmentFit(nextFit);
    const nextProduct = resolveDesignProduct(
      design,
      nextFit,
      preferredProductType,
    );
    const nextColors = getDesignApplicableColors(design, nextProduct);
    setColor(
      resolveDesignPreviewColor(
        design,
        nextProduct,
        nextColors.includes(color) ? color : undefined,
      ),
    );
    setSize(nextProduct.sizes?.[0] ?? '');
    const params = new URLSearchParams(searchParams.toString());
    params.set('fit', nextFit);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const returnTo = sanitizeReturnTo(searchParams.get('returnTo'));

  const isStaticUploadDesign =
    isUploadOnlyProduct(product) && isImageDesignTemplate(design);

  const customizeHref = buildCustomizerUrl(product.id, product.type, {
    ...(isStaticUploadDesign ? {} : { design: design.id }),
    color: previewColor,
    size: size || undefined,
    ...(applicableFits.length > 0 ? { fit: garmentFit } : {}),
    ...(returnTo ? { returnTo } : {}),
  });
  const secondaryLabel = isStaticUploadDesign
    ? tdp('createOwnDesign')
    : isTextDesignTemplate(design)
      ? td('customizeWithPhoto')
      : tdp('customizeButton');

  async function handleAddToCart() {
    if (!product) return;

    setOrdering(true);
    try {
      let capturedPreview: string | undefined;
      if (previewRef.current) {
        capturedPreview = await capturePreviewElement(previewRef.current);
      }

      addItem(
        buildPremadeDesignCartPayload({
          product,
          design,
          color: previewColor,
          size: size || undefined,
          name: `${getProductCatalogLabel(product, tp(product.type), ti)} — ${displayName}`,
          price: product.basePrice,
          capturedPreview,
        }),
      );
      router.push('/cart');
    } finally {
      setOrdering(false);
    }
  }

  const backType = normalizeProductTypeRoute(
    preferredProductType && design.productTypes.includes(preferredProductType)
      ? preferredProductType
      : product.type,
  );
  const readyDesignsBackHref = productTypeHref(backType);
  const backHref = returnTo ?? readyDesignsBackHref;
  const backLabel = returnTo
    ? tdp('backToDesigns')
    : tdp('backToType', { type: tTypesPlural(backType) });

  return (
    <div className="space-y-10 pb-24 lg:pb-0">
      <ArchiveBackLink
        fallbackHref={backHref}
        label={backLabel}
        className="hover:text-brand-600"
      />

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <Reveal>
          <Card className="overflow-hidden p-4 sm:p-6">
            {isDualSided ? (
              <div className="mb-4 flex justify-center">
                <div
                  role="tablist"
                  aria-label={tdp('sideSwitcherLabel')}
                  className="inline-flex rounded-lg bg-ink-100 p-1"
                >
                  {designSides.map((sideOption) => (
                    <button
                      key={sideOption}
                      type="button"
                      role="tab"
                      aria-selected={activePreviewSide === sideOption}
                      onClick={() => setPreviewSide(sideOption)}
                      className={cn(
                        'rounded-md px-4 py-1.5 text-sm font-semibold transition',
                        activePreviewSide === sideOption
                          ? 'bg-white text-brand-700 shadow-sm'
                          : 'text-ink-600 hover:text-ink-900',
                      )}
                    >
                      {sideOption === 'back'
                        ? tCustomizer('back')
                        : tCustomizer('front')}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div ref={previewRef}>
              {isTextDesignTemplate(design) || isOverlayDesignTemplate(design) ? (
                <DesignTemplatePreview
                  product={product}
                  color={color}
                  design={design}
                  typeLabel={tp(product.type)}
                  side={activePreviewSide}
                  allowDrinkware3d={false}
                />
              ) : isImageDesignTemplate(design) && design.image ? (
                <div className="relative aspect-square overflow-hidden bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={design.image}
                    alt={displayName}
                    className="h-full w-full object-contain p-4"
                  />
                </div>
              ) : null}
            </div>
          </Card>
        </Reveal>

        <Reveal delay={100}>
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-700">
                  {tp(product.type)}
                </span>
                {design.collection ? (
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                    {design.collection}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-3 text-3xl font-bold text-ink-900">{displayName}</h1>
              <p className="mt-2 text-2xl font-semibold text-brand-600">
                {isHoodieProduct(product) ? (
                  <ProductSalePrice
                    product={product}
                    size={size}
                    locale={locale}
                    printPackage={getPremadePrintPackage(design, 'hoodie')}
                  />
                ) : (
                  formatPrice(
                    isTshirtProduct(product) || isBodysuitProduct(product)
                      ? getPremadeDesignUnitPrice(product, design)
                      : product.basePrice,
                    locale,
                  )
                )}
              </p>
              {couplePack && couplePackTitle ? (
                <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-ink-600">
                  <Heart
                    className="inline h-3.5 w-3.5 shrink-0 translate-y-0.5 text-brand-600"
                    aria-hidden
                  />
                  <span>
                    {tdp('couplePackNote', { name: couplePackTitle })}
                  </span>
                  <Link
                    href={buildCouplePackDetailUrl(couplePack.id)}
                    className="font-medium text-brand-700 underline-offset-2 hover:underline"
                  >
                    {tdp('viewCouplePack')}
                  </Link>
                </p>
              ) : null}
            </div>

            <GarmentFitSelector
              fits={applicableFits}
              value={garmentFit}
              onChange={handleGarmentFitChange}
            />

            {isBodysuitProduct(product) ? (
              <BodysuitStyleSelector
                options={bodysuitOptions}
                valueId={product.id}
                onChange={setBodysuitProductId}
              />
            ) : null}

            {applicableColors.length > 1 ? (
              <DesignColorPicker
                colors={applicableColors}
                value={color}
                onChange={setColor}
                variant="default"
              />
            ) : null}

            {product.sizes ? (
              <div>
                <label className="mb-2 block text-sm font-medium text-ink-700">
                  {t('customizer.selectSize')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setSize(value)}
                      className={`min-h-10 min-w-10 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                        size === value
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

            <div className="flex flex-col gap-3 sm:flex-row">
              {canQuickOrder ? (
                <Button
                  className="flex-1 normal-case tracking-normal"
                  onClick={handleAddToCart}
                  loading={ordering}
                  disabled={ordering}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  {ordering ? tCustomizer('capturing') : tdp('addToCart')}
                </Button>
              ) : null}
              <Link href={customizeHref} className={canQuickOrder ? 'flex-1' : 'w-full'}>
                <Button
                  variant={canQuickOrder ? 'outline' : 'primary'}
                  className="w-full normal-case tracking-normal"
                >
                  {isStaticUploadDesign ? (
                    <Upload className="mr-2 h-4 w-4" />
                  ) : (
                    <Palette className="mr-2 h-4 w-4" />
                  )}
                  {secondaryLabel}
                </Button>
              </Link>
            </div>

            {specs ? (
              <Card className="space-y-4 p-5">
                <h2 className="text-lg font-semibold text-ink-900">
                  {tdp('productSpecs')}
                </h2>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-ink-100 pb-3">
                    <dt className="text-ink-500">{tdp('material')}</dt>
                    <dd className="font-medium text-ink-900">
                      {tdp(`specs.${specs.materialKey}`)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-ink-100 pb-3">
                    <dt className="text-ink-500">{tdp('fit')}</dt>
                    <dd className="font-medium text-ink-900">
                      {tdp(`specs.${fitLabelKey}`)}
                    </dd>
                  </div>
                  {specs.careKey ? (
                    <div className="flex justify-between gap-4 border-b border-ink-100 pb-3">
                      <dt className="text-ink-500">{tdp('care')}</dt>
                      <dd className="font-medium text-ink-900">
                        {tdp(`specs.${specs.careKey}`)}
                      </dd>
                    </div>
                  ) : null}
                  {specs.ecoFriendlyKey ? (
                    <div className="flex items-center gap-2 pt-1 text-emerald-700">
                      <Leaf className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="text-sm font-medium">
                        {tdp(`specs.${specs.ecoFriendlyKey}`)}
                      </span>
                    </div>
                  ) : null}
                </dl>
              </Card>
            ) : null}

            {isTextDesignTemplate(design) && design.textStyle ? (
              <Card className="p-5">
                <h2 className="mb-2 text-sm font-medium text-ink-500">
                  {tdp('designText')}
                </h2>
                <p className="whitespace-pre-line text-ink-800">
                  {design.textStyle.text}
                </p>
              </Card>
            ) : null}
          </div>
        </Reveal>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg gap-2">
          {canQuickOrder ? (
            <Button
              className="flex-1 normal-case tracking-normal"
              onClick={handleAddToCart}
              loading={ordering}
              disabled={ordering}
            >
              <ShoppingCart className="mr-1.5 h-4 w-4" />
              {tdp('addToCart')}
            </Button>
          ) : null}
          <Link href={customizeHref} className="flex-1">
            <Button
              variant={canQuickOrder ? 'outline' : 'primary'}
              className="w-full normal-case tracking-normal"
            >
              {isStaticUploadDesign ? (
                <Upload className="mr-1.5 h-4 w-4" />
              ) : (
                <Sparkles className="mr-1.5 h-4 w-4" />
              )}
              {secondaryLabel}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
