'use client';

import { useMemo, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { products } from '@/lib/data/catalog';
import { isUploadOnlyProduct } from '@/lib/products/upload-only-products';
import { getProductOffering } from '@/lib/products/offering';
import { isHoodieProduct } from '@/lib/products/hoodie-catalog';
import { getHoodieSizeSurcharge } from '@/lib/products/hoodie-pricing';
import { getProductSpecs } from '@/lib/products/product-specs';
import { ProductSalePrice } from '@/components/products/ProductSalePrice';
import { getColorSwatchDisplayHex } from '@/lib/products/product-color-labels';
import {
  getProductPaths,
} from '@/lib/products/paths';
import { resolveProductId } from '@/lib/products/product-id-aliases';
import { Card } from '@/components/ui/Card';
import { ProductImageCarousel } from '@/components/products/ProductImageCarousel';
import { ProductPathChooser } from '@/components/products/ProductPathChooser';
import { Reveal } from '@/components/motion/Reveal';
import { ArrowLeft, Leaf, Palette, Sparkles, Upload } from 'lucide-react';

export function ProductDetail({ productId }: { productId: string }) {
  const t = useTranslations('products');
  const td = useTranslations('products.detail');
  const tdp = useTranslations('products.designPdp');
  const tc = useTranslations('products.customizer');
  const tp = useTranslations('products.types');
  const ti = useTranslations('products.items');
  const locale = useLocale();

  const product = useMemo(
    () => products.find((p) => p.id === resolveProductId(productId)),
    [productId],
  );

  const [color, setColor] = useState(product?.colors?.[0] || '#ffffff');
  const [size, setSize] = useState(product?.sizes?.[0] ?? '');

  const offering = useMemo(
    () => (product ? getProductOffering(product) : null),
    [product],
  );

  if (!product || !offering) {
    return <p>{td('notFound')}</p>;
  }

  const paths = getProductPaths(product.id, product.type, { color, size });
  const readyDesignsHref = paths.premadeDesigns;
  const productLabel = product.nameKey
    ? ti(product.nameKey)
    : tp(product.type);
  const isUpload = isUploadOnlyProduct(product);
  const specs = getProductSpecs(product.type);
  const detailDescription = isUpload
    ? td('uploadDescription')
    : product.detailDescriptionKey
      ? td(`productDescriptions.${product.detailDescriptionKey}`)
      : td('description');
  const detailNote = product.detailNoteKey
    ? td(`productNotes.${product.detailNoteKey}`)
    : null;

  return (
    <div className="min-w-0 max-w-full space-y-10 pb-24 lg:pb-0">
      <Link
        href="/products"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink-600 transition hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        {td('backToProducts')}
      </Link>

      <div className="grid min-w-0 gap-8 lg:grid-cols-2 lg:items-start">
        <Reveal className="min-w-0">
          <Card className="flex min-w-0 flex-col items-center justify-center overflow-x-clip p-6">
            <p className="mb-4 text-sm font-medium text-ink-500">
              {td('blankProduct')}
            </p>
            <ProductImageCarousel
              product={product}
              color={color}
              typeLabel={productLabel}
            />

            {product.colors && (
              <div className="mt-6 w-full max-w-sm">
                <label className="mb-2 block text-center text-sm font-medium text-ink-700">
                  {t('customizer.selectColor')}
                </label>
                <div className="flex flex-wrap justify-center gap-3">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`h-11 w-11 rounded-full border-2 transition ${
                        color === c
                          ? 'border-brand-600 ring-2 ring-brand-200'
                          : 'border-ink-200'
                      }`}
                      style={{ backgroundColor: getColorSwatchDisplayHex(c) }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>
            )}

            {product.sizes && (
              <div className="mt-4 w-full max-w-sm">
                <label className="mb-2 block text-center text-sm font-medium text-ink-700">
                  {t('customizer.selectSize')}
                </label>
                <div className="flex flex-wrap justify-center gap-2">
                  {product.sizes.map((s) => {
                    const surcharge = isHoodieProduct(product)
                      ? getHoodieSizeSurcharge(s)
                      : 0;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        className={`min-h-10 min-w-10 rounded-lg px-3 py-1.5 text-sm font-medium ${
                          size === s
                            ? 'bg-brand-600 text-white'
                            : 'bg-ink-100 text-ink-600'
                        }`}
                      >
                        {s}
                        {surcharge > 0 ? (
                          <span className="mt-0.5 block text-[10px] font-semibold opacity-80">
                            +{surcharge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </Reveal>

        <Reveal delay={100} className="min-w-0">
          <div className="flex min-w-0 flex-col gap-6 lg:min-h-full">
            <div>
              <h1 className="text-3xl font-bold text-ink-900">
                {productLabel}
              </h1>
              <p className="mt-2 text-xl">
                <ProductSalePrice
                  product={product}
                  size={size}
                  locale={locale}
                  showFromPrefix={!size}
                />
              </p>
              <p className="mt-4 text-ink-600">{detailDescription}</p>
              {detailNote ? (
                <p className="mt-2 text-sm text-ink-500">{detailNote}</p>
              ) : null}
              {isHoodieProduct(product) ? (
                <p className="mt-2 text-sm text-ink-500">
                  {tc('hoodieSizeSurchargeNote')}
                </p>
              ) : null}
            </div>

            {specs && isHoodieProduct(product) ? (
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
                      {tdp(`specs.${specs.fitKey}`)}
                    </dd>
                  </div>
                  {specs.careKey ? (
                    <div className="flex justify-between gap-4 pb-1">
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

            {isUpload ? (
              <div className="flex w-full flex-col gap-3 sm:max-w-sm">
                <Link
                  href={paths.custom}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-base font-medium text-white transition hover:bg-brand-700"
                >
                  <Upload className="h-5 w-5" />
                  {td('uploadCta')}
                </Link>
                {offering.hasPremade ? (
                  <Link
                    href={readyDesignsHref}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-ink-200 bg-white px-6 py-3 text-base font-medium text-ink-800 transition hover:border-brand-300 hover:bg-brand-50"
                  >
                    <Sparkles className="h-5 w-5" />
                    {td('viewReadyDesigns')}
                  </Link>
                ) : null}
              </div>
            ) : null}

            {!isUpload ? (
              <div className="lg:border-t lg:border-ink-200 lg:pt-6">
                <ProductPathChooser
                  productId={product.id}
                  productType={product.type}
                  offering={offering}
                  color={color}
                  size={size}
                  variant="sidebar"
                />
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto max-w-lg">
          {isUpload ? (
            <div className="flex flex-col gap-2">
              <Link
                href={paths.custom}
                className="inline-flex w-full min-h-[3rem] items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-base font-medium text-white transition hover:bg-brand-700"
              >
                <Upload className="h-5 w-5" aria-hidden />
                {td('uploadCta')}
              </Link>
              {offering.hasPremade ? (
                <Link
                  href={readyDesignsHref}
                  className="inline-flex w-full min-h-[3rem] items-center justify-center gap-2 rounded-lg border border-ink-200 bg-white px-6 py-3 text-base font-medium text-ink-800 transition hover:bg-ink-50"
                >
                  <Sparkles className="h-5 w-5" aria-hidden />
                  {td('viewReadyDesigns')}
                </Link>
              ) : null}
            </div>
          ) : offering.hasPremade ? (
            <div className="grid min-w-0 grid-cols-2 gap-2">
              <Link
                href={readyDesignsHref}
                className="inline-flex min-h-[3rem] min-w-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{td('mobileQuickOrder')}</span>
              </Link>
              <Link
                href={paths.custom}
                className="inline-flex min-h-[3rem] items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm font-medium text-ink-800 transition hover:bg-ink-50"
              >
                <Palette className="h-4 w-4 shrink-0" aria-hidden />
                {td('mobileDesignOwn')}
              </Link>
            </div>
          ) : (
            <Link
              href={paths.custom}
              className="inline-flex w-full min-h-[3rem] items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-base font-medium text-white transition hover:bg-brand-700"
            >
              <Palette className="h-5 w-5" aria-hidden />
              {t('customize')}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
