"use client";



import { useState } from "react";

import { useTranslations, useLocale } from "next-intl";

import { Link } from "@/i18n/navigation";

import { useCart } from "@/components/cart/CartProvider";

import { formatPrice, cn } from "@/lib/utils";
import { isHoodieProduct } from "@/lib/products/hoodie-catalog";
import { isUploadOnlyProduct } from "@/lib/products/upload-only-products";
import { getHoodieUnitPrice } from "@/lib/products/hoodie-pricing";
import { isTshirtPrintPackage } from "@/lib/products/tshirt-print-pricing";
import { getColorSwatchDisplayHex } from "@/lib/products/product-color-labels";
import {
  MAX_PHOTOS_PER_ORDER,
  MAX_STICKERS_PER_ORDER,
  validateOrderAssetLimits,
} from "@/lib/orders/order-assets";

import { Button } from "@/components/ui/Button";

import { Card } from "@/components/ui/Card";

import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";

import { ArrowRight, Trash2, Pencil } from "lucide-react";

import {
  buildCustomizerEditUrl,
  formatProductCartName,
  getCartItemColor,
  getCartItemDisplayName,
  getCartItemPreviewImages,
  getCartItemProduct,
  getCartItemSize,
  getProductCatalogLabel,
  isCustomizedCartItem,
} from "@/lib/cart/product-cart";
import {
  buildBrandingPackEditUrl,
  getBrandingPackCartPreviewImages,
  isBrandingPackCartItem,
} from "@/lib/products/branding-pack-cart";
import {
  buildChristmasGiftSetCartItemUpdateForBodysuitSize,
  buildChristmasGiftSetPackEditUrl,
  getChristmasGiftSetCartPreviewImages,
  getChristmasGiftSetStateFromCartItem,
  isChristmasGiftSetCartItem,
} from "@/lib/products/christmas-gift-set-cart";
import { ChristmasGiftSetCartDetails } from "@/components/cart/ChristmasGiftSetCartDetails";
import {
  buildChristmasFamilyCartItemUpdateForMemberSize,
  buildChristmasFamilyPackEditUrl,
  getChristmasFamilyCartPreviewImages,
  getChristmasFamilyStateFromCartItem,
  isChristmasFamilyPackCartItem,
} from "@/lib/products/christmas-family-cart";
import { ChristmasFamilyCartDetails } from "@/components/cart/ChristmasFamilyCartDetails";
import type { ChristmasFamilyMemberRole } from "@/lib/data/christmas-family-pack";
import { buildDesignEditUrl } from "@/lib/cart/design-cart";
import { CartDrinkwarePreview } from "@/components/cart/CartDrinkwarePreview";
import { CartDeliveryNotice } from "@/components/cart/CartDeliveryNotice";
import { getOrderDeliveryFeeMkd } from "@/lib/orders/delivery-pricing";
import { isCylindricalDrinkwareType } from "@/lib/products/product-mockup-layout";
import { isStudentPrintCartItem } from "@/lib/students/student-print-cart";
import { StudentPrintCartDetails } from "@/components/students/StudentPrintCartDetails";
import { BusinessCardCartDetails } from "@/components/designs/BusinessCardCartDetails";
import { isBusinessCardCartItem } from "@/lib/designs/business-card-print-options";
import { MenuPrintCartDetails } from "@/components/designs/MenuPrintCartDetails";
import { isMenuPrintCartItem } from "@/lib/designs/menu-print-options";
import { WeddingPrintCartDetails } from "@/components/designs/WeddingPrintCartDetails";
import { isWeddingPrintCartItem } from "@/lib/designs/wedding-print-options";



export function CartPageContent() {

  const t = useTranslations("cart");

  const tc = useTranslations("products.customizer");

  const tp = useTranslations("products.types");
  const ti = useTranslations("products.items");

  const locale = useLocale();

  const { items, removeItem, updateQuantity, updateItem, total, hydrated } = useCart();
  const cargoDeliveryFee = getOrderDeliveryFeeMkd({
    fulfillmentMethod: "cargo",
    merchandiseSubtotalMkd: total,
  });

  const assetLimits = validateOrderAssetLimits({
    items: items.map(
      ({ type, name, price, quantity, metadata, fileIds }) => ({
        type,
        name,
        price,
        quantity,
        metadata,
        fileIds,
      }),
    ),
    fileIds: [],
  });

  const cartLimitMessage = !assetLimits.ok
    ? assetLimits.error === "too_many_stickers"
      ? t("orderStickerLimit", { max: MAX_STICKERS_PER_ORDER })
      : t("orderPhotoLimit", { max: MAX_PHOTOS_PER_ORDER })
    : null;

  const [lightbox, setLightbox] = useState<{

    images: { src: string; label?: string }[];

    index: number;

  } | null>(null);



  if (!hydrated) {
    return (
      <div className="py-16 text-center">
        <p className="text-ink-500">{t("loading")}</p>
      </div>
    );
  }

  if (items.length === 0) {

    return (

      <div className="py-16 text-center">

        <p className="text-lg text-ink-500">{t("empty")}</p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">

          <Link href="/products">

            <Button>{t("browseProducts")}</Button>

          </Link>

          <Link href="/services">

            <Button variant="outline">{t("browseServices")}</Button>

          </Link>

        </div>

      </div>

    );

  }



  function handleFamilyPackMemberSizeChange(
    itemId: string,
    role: ChristmasFamilyMemberRole,
    newSize: string,
  ) {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const patch = buildChristmasFamilyCartItemUpdateForMemberSize(
      item,
      role,
      newSize,
    );
    if (patch) updateItem(itemId, patch);
  }

  function handleGiftSetBodysuitSizeChange(itemId: string, newSize: string) {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const patch = buildChristmasGiftSetCartItemUpdateForBodysuitSize(
      item,
      newSize,
    );
    if (patch) updateItem(itemId, patch);
  }

  function handleSizeChange(
    itemId: string,
    newSize: string,
    productType: string,
    product: ReturnType<typeof getCartItemProduct>,
  ) {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const typeLabel = product
      ? getProductCatalogLabel(product, tp(product.type), ti)
      : tp(productType as "t-shirt" | "mug" | "cup" | "bag" | "gift-set");
    updateItem(itemId, {
      name: formatProductCartName(typeLabel, newSize, product),
      ...(product && isHoodieProduct(product)
        ? {
            price: getHoodieUnitPrice(
              product,
              newSize,
              typeof item.metadata?.printPackage === "string" &&
                isTshirtPrintPackage(item.metadata.printPackage)
                ? item.metadata.printPackage
                : "front-small",
            ),
          }
        : {}),
      metadata: {
        ...item.metadata,
        size: newSize,
      },
    });
  }



  return (

    <>

      <CheckoutSteps current="cart" />

      <div className="grid min-w-0 gap-8 lg:grid-cols-[1fr_360px]">

        <div className="min-w-0 space-y-4">

          {items.map((item) => {

            const isGiftSetPack = isChristmasGiftSetCartItem(item);
            const isFamilyPack = isChristmasFamilyPackCartItem(item);
            const isBrandingPack = isBrandingPackCartItem(item);
            const isAggregatedPack =
              isBrandingPack || isGiftSetPack || isFamilyPack;

            const previewImages = isBrandingPack
              ? getBrandingPackCartPreviewImages(item)
              : isGiftSetPack
                ? getChristmasGiftSetCartPreviewImages(item, locale)
                : isFamilyPack
                  ? getChristmasFamilyCartPreviewImages(item, locale)
              : getCartItemPreviewImages(item, {
              front: tc('front'),
              back: tc('back'),
              left: tc('left'),
              right: tc('right'),
              magnet: t('magnetPreview'),
              product: t('productPreview'),
              upload: t('uploadPreview'),
            });

            const product = isAggregatedPack
              ? undefined
              : getCartItemProduct(item);

            const color = isAggregatedPack
              ? undefined
              : getCartItemColor(item);

            const size = isAggregatedPack
              ? undefined
              : getCartItemSize(item);

            const giftSetState = isGiftSetPack
              ? getChristmasGiftSetStateFromCartItem(item)
              : null;
            const familyPackState = isFamilyPack
              ? getChristmasFamilyStateFromCartItem(item)
              : null;

            const editUrl = isBrandingPack
              ? buildBrandingPackEditUrl(item.id)
              : isGiftSetPack && giftSetState
                ? buildChristmasGiftSetPackEditUrl(giftSetState.packId)
                : isFamilyPack && familyPackState
                  ? buildChristmasFamilyPackEditUrl(
                      familyPackState.packId,
                      item.id,
                    )
              : item.type === "design"
                ? buildDesignEditUrl(item)
                : buildCustomizerEditUrl(item);

            const isStaticPremadeUpload =
              Boolean(product) &&
              isUploadOnlyProduct(product!) &&
              item.metadata?.designKind === "image" &&
              typeof item.metadata?.designTemplateId === "string";

            const showEdit = isStaticPremadeUpload
              ? false
              : isAggregatedPack
              ? true
              : item.type === "design"
                ? Boolean(editUrl)
                : isCustomizedCartItem(item) && Boolean(editUrl);
            const isMagnet = product?.type === 'magnet';
            const designAspect =
              item.type === 'design' &&
              typeof item.metadata?.previewAspectRatio === 'number'
                ? item.metadata.previewAspectRatio
                : null;
            const isWideDesign = Boolean(designAspect && designAspect > 1.1);
            const multiSidePreviews = !isMagnet && previewImages.length > 2;
            const dualPreviewLayout =
              !isWideDesign && previewImages.length === 2;
            const isDualDrinkwarePreviews =
              dualPreviewLayout &&
              product &&
              isCylindricalDrinkwareType(product.type);
            const isDrinkwarePreview =
              Boolean(
                product &&
                  isCylindricalDrinkwareType(product.type) &&
                  previewImages.length > 0,
              );

            return (

              <Card
                key={item.id}
                className={cn(
                  "min-w-0 max-w-full flex gap-3 overflow-x-clip p-4 sm:gap-4 sm:p-6",
                  multiSidePreviews
                    ? "flex-col lg:flex-row lg:items-start"
                    : isDrinkwarePreview || dualPreviewLayout
                      ? "flex-col sm:flex-row sm:items-start"
                      : "flex-row items-start",
                )}
              >

                {isDrinkwarePreview && product ? (
                  <CartDrinkwarePreview
                    item={item}
                    product={product}
                    previewImages={previewImages}
                    onOpenLightbox={(index) =>
                      setLightbox({ images: previewImages, index })
                    }
                  />
                ) : previewImages.length > 0 ? (

                  <div
                    className={cn(
                      multiSidePreviews
                        ? "grid w-full grid-cols-2 items-start gap-1.5 lg:flex lg:w-auto lg:shrink-0 lg:gap-1"
                        : isDualDrinkwarePreviews
                          ? "flex w-auto shrink-0 gap-1.5"
                          : dualPreviewLayout
                            ? "grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:gap-1"
                            : "flex w-auto shrink-0 gap-1",
                    )}
                  >

                    {previewImages.map((img, index) => (

                      <button

                        key={`${item.id}-${index}`}

                        type="button"

                        onClick={() =>

                          setLightbox({ images: previewImages, index })

                        }

                        className={cn(
                          "group relative flex items-center justify-center overflow-hidden rounded-lg border border-ink-200 bg-ink-50 transition hover:border-brand-400 hover:ring-2 hover:ring-brand-200",
                          multiSidePreviews
                            ? "aspect-square w-full lg:h-20 lg:w-20"
                            : isDualDrinkwarePreviews
                              ? "h-36 w-[6.75rem] shrink-0 aspect-[3/4]"
                              : dualPreviewLayout
                                ? "w-full aspect-square sm:h-20 sm:w-20 sm:shrink-0 sm:aspect-auto"
                                : isWideDesign
                                  ? "h-16 w-[6rem] shrink-0 sm:h-20 sm:w-[7.5rem]"
                                  : "h-16 w-16 shrink-0 sm:h-20 sm:w-20",
                        )}

                        aria-label={t("zoomPreview")}

                      >

                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img

                          src={img.src}

                          alt={img.label ?? ""}

                          className="h-full w-full object-contain transition group-hover:scale-105"

                        />

                        {img.label && previewImages.length > 1 && (

                          <span className="absolute bottom-0 left-0 right-0 bg-black/50 px-1 py-0.5 text-center text-[9px] font-medium text-white">

                            {img.label}

                          </span>

                        )}

                      </button>

                    ))}

                  </div>

                ) : null}

                <div className="flex min-w-0 flex-1 flex-col">

                  <div className="flex items-start justify-between gap-2">

                    <div className="min-w-0">

                      <span className="text-xs font-medium uppercase text-brand-600">

                        {t(`itemTypes.${item.type}`)}

                      </span>

                      <h3 className="font-semibold text-ink-900">
                        {getCartItemDisplayName(
                          item,
                          product,
                          product ? tp(product.type) : "",
                          ti,
                        )}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-ink-500">

                        {color && (

                          <span className="inline-flex items-center gap-1.5">

                            {t("color")}

                            <span

                              className="inline-block h-4 w-4 rounded-full border border-ink-200"

                              style={{ backgroundColor: getColorSwatchDisplayHex(color) }}

                              title={color}

                            />

                          </span>

                        )}

                        {product?.sizes?.length && size && (

                          <span>

                            {t("size")}: {size}

                          </span>

                        )}

                      </div>

                      <p className="mt-1 text-sm text-ink-500">

                        {formatPrice(item.price, locale)} × {item.quantity}

                      </p>

                      {isStudentPrintCartItem(item) ? (
                        <StudentPrintCartDetails item={item} />
                      ) : null}
                      {isBusinessCardCartItem(item) ? (
                        <BusinessCardCartDetails item={item} />
                      ) : null}
                      {isMenuPrintCartItem(item) ? (
                        <MenuPrintCartDetails item={item} />
                      ) : null}
                      {isWeddingPrintCartItem(item) ? (
                        <WeddingPrintCartDetails item={item} />
                      ) : null}
                      {isGiftSetPack ? (
                        <ChristmasGiftSetCartDetails
                          item={item}
                          onBodysuitSizeChange={(nextSize) =>
                            handleGiftSetBodysuitSizeChange(item.id, nextSize)
                          }
                        />
                      ) : null}
                      {isFamilyPack ? (
                        <ChristmasFamilyCartDetails
                          item={item}
                          onMemberSizeChange={(role, nextSize) =>
                            handleFamilyPackMemberSizeChange(
                              item.id,
                              role,
                              nextSize,
                            )
                          }
                        />
                      ) : null}

                    </div>

                    <button

                      type="button"

                      onClick={() => removeItem(item.id)}

                      className="shrink-0 rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-red-600"

                      aria-label={t("remove")}

                    >

                      <Trash2 className="h-4 w-4" />

                    </button>

                  </div>



                  <div className="mt-2 flex flex-wrap items-center gap-2">

                    {product?.sizes?.length && (

                      <select

                        value={size ?? product.sizes[0]}

                        onChange={(e) =>

                          handleSizeChange(

                            item.id,

                            e.target.value,

                            product.type,

                            product,

                          )

                        }

                        className="rounded-lg border border-ink-300 bg-white px-2 py-1 text-sm text-ink-700"

                        aria-label={t("changeSize")}

                      >

                        {product.sizes.map((s) => (

                          <option key={s} value={s}>

                            {s}

                          </option>

                        ))}

                      </select>

                    )}

                    {showEdit && editUrl && (

                      <Link href={editUrl}>

                        <Button size="sm" variant="outline" className="gap-1.5">

                          <Pencil className="h-3.5 w-3.5" />

                          {isBrandingPack
                            ? t("customizeBrandingPack")
                            : isGiftSetPack
                              ? t("customizeGiftSet")
                              : isFamilyPack
                                ? t("customizeFamilyPack")
                                : t("editDesign")}

                        </Button>

                      </Link>

                    )}

                  </div>



                  {/* Print jobs carry tirage in metadata — hide the generic stepper. */}
                  {isMenuPrintCartItem(item) ||
                  isBusinessCardCartItem(item) ||
                  isWeddingPrintCartItem(item) ? null : (
                    <div className="mt-auto flex items-center gap-2 pt-2">
                      <span className="text-sm text-ink-500">{t("quantity")}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="rounded-md border border-ink-300 px-2 py-0.5 text-sm"
                        disabled={item.quantity <= 1}
                      >
                        −
                      </button>
                      <span className="text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="rounded-md border border-ink-300 px-2 py-0.5 text-sm"
                      >
                        +
                      </button>
                    </div>
                  )}

                </div>

              </Card>

            );

          })}

        </div>



        <Card className="h-fit p-4 sm:p-6">

          <div className="flex justify-between text-sm">

            <span className="text-ink-500">{t("subtotal")}</span>

            <span className="font-medium">{formatPrice(total, locale)}</span>

          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-ink-500">{t("delivery")}</span>
            <span
              className={
                cargoDeliveryFee === 0
                  ? "font-semibold text-emerald-700"
                  : "font-medium"
              }
            >
              {cargoDeliveryFee === 0
                ? t("deliveryFree")
                : formatPrice(cargoDeliveryFee, locale)}
            </span>
          </div>

          <CartDeliveryNotice subtotal={total} />

          <div className="mt-3 flex justify-between border-t border-ink-200 pt-3">

            <span className="font-semibold text-ink-900">{t("total")}</span>

            <span className="text-lg font-bold text-brand-600">

              {formatPrice(total + cargoDeliveryFee, locale)}

            </span>

          </div>

          <p className="mt-2 text-xs text-ink-400">{t("paymentOnDelivery")}</p>

          {cartLimitMessage ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {cartLimitMessage}
            </p>
          ) : null}

          <p className="mt-5 text-sm leading-relaxed text-ink-600">
            {t("checkoutNextStep")}
          </p>
          {cartLimitMessage ? (
            <Button size="lg" className="mt-2 w-full" disabled>
              {t("checkout")}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Link href="/checkout" className="mt-2 block">
              <Button size="lg" className="w-full">
                {t("checkout")}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Button>
            </Link>
          )}

        </Card>

      </div>



      {lightbox && (

        <ImageLightbox

          images={lightbox.images}

          initialIndex={lightbox.index}

          onClose={() => setLightbox(null)}

        />

      )}

    </>

  );

}

