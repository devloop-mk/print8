import {
  getProductMockup,
  isImageDesignTemplate,
  type Product,
  type ProductDesignTemplate,
  type ProductSide,
  type ProductType,
} from '@/lib/data/catalog';
import type { CartItem } from '@/lib/cart/types';
import {
  sideDesignsFromTemplate,
  type SideDesign,
} from '@/lib/products/design-state';
import {
  getDesignSides,
  getInitialCustomizerSide,
} from '@/lib/products/design-sides';
import { getSideMetadataPrefix } from '@/lib/products/product-sides';
import { serializePlacedStickers } from '@/lib/products/sticker-library';
import {
  getPlacedPhotos,
  serializePlacedPhotos,
} from '@/lib/products/photo-layers';
import { writeTextMetadata } from '@/lib/products/text-layers';
import { writePremadeArtworkSourceMetadata } from '@/lib/products/premade-artwork-source';
import { resolveAssetUrl } from '@/lib/storage/asset-url';
import { resolveOverlayPlacementForSide } from '@/lib/products/design-overlay';
import { getBagUnitPrice, isBagProduct } from '@/lib/products/bag-print-pricing';
import {
  classifyDrinkwarePrintTierFromTemplate,
  getDrinkwareUnitPrice,
  isDrinkwareProduct,
} from '@/lib/products/drinkware-print-pricing';
import {
  deriveTshirtPrintPackage,
  getTshirtUnitPrice,
  isTshirtProduct,
  type TshirtContentFootprint,
  type TshirtPrintPackage,
} from '@/lib/products/tshirt-print-pricing';
import {
  getBodysuitUnitPrice,
  isBodysuitProduct,
} from '@/lib/products/bodysuit-catalog';
import { isHoodieProduct } from '@/lib/products/hoodie-catalog';
import { getHoodieUnitPrice } from '@/lib/products/hoodie-pricing';

export function writeSideDesignMetadata(
  metadata: Record<string, string | number | boolean>,
  side: ProductSide,
  design: SideDesign,
) {
  const prefix = getSideMetadataPrefix(side);

  writeTextMetadata(metadata, prefix, design);
  metadata[`${prefix}IsTextTemplate`] = design.isTextTemplate;
  metadata[`${prefix}UploadedImageScale`] = design.uploadedImageScale;
  metadata[`${prefix}UploadedImagePositionX`] = design.uploadedImagePosition.x;
  metadata[`${prefix}UploadedImagePositionY`] = design.uploadedImagePosition.y;

  if (design.premadeDesignImage) {
    metadata[`${prefix}PremadeDesignImage`] = design.premadeDesignImage;
  }
  if (design.premadeDesignId) {
    metadata[`${prefix}PremadeDesignId`] = design.premadeDesignId;
  }
  if (design.isRecolorableOverlay) {
    metadata[`${prefix}IsRecolorableOverlay`] = true;
    if (design.overlaySvg) metadata[`${prefix}OverlaySvg`] = design.overlaySvg;
    if (design.overlaySvgColors?.primary) {
      metadata[`${prefix}OverlaySvgPrimary`] = design.overlaySvgColors.primary;
    }
    if (design.overlaySvgColors?.secondary) {
      metadata[`${prefix}OverlaySvgSecondary`] =
        design.overlaySvgColors.secondary;
    }
  }
  if (design.overlayColorVariants) {
    metadata[`${prefix}HasOverlayVariants`] = true;
  }
  if (design.overlayRaster) {
    metadata[`${prefix}OverlayRaster`] = design.overlayRaster;
  }
  const placedPhotos = getPlacedPhotos(design);
  if (placedPhotos.length > 0) {
    metadata[`${prefix}UploadedPhotos`] = serializePlacedPhotos(placedPhotos);
    const primary = placedPhotos[0];
    metadata[`${prefix}UploadedFileId`] = primary.fileId;
    if (primary.previewUrl) {
      metadata[`${prefix}UploadedPreviewUrl`] = primary.previewUrl;
    }
    metadata[`${prefix}UploadedImageScale`] = primary.scale;
    metadata[`${prefix}UploadedImagePositionX`] = primary.position.x;
    metadata[`${prefix}UploadedImagePositionY`] = primary.position.y;
  } else if (design.uploadedFile?.previewUrl) {
    metadata[`${prefix}UploadedPreviewUrl`] = design.uploadedFile.previewUrl;
    if (design.uploadedFile.fileId) {
      metadata[`${prefix}UploadedFileId`] = design.uploadedFile.fileId;
    }
  }
  if (design.stickers.length > 0) {
    metadata[`${prefix}Stickers`] = serializePlacedStickers(design.stickers);
  }
}

export function writeSideDesignMetadataWithTemplate(
  metadata: Record<string, string | number | boolean>,
  side: ProductSide,
  design: SideDesign,
  template: ProductDesignTemplate | null,
) {
  writeSideDesignMetadata(metadata, side, design);
  if (!template) return;
  const prefix = getSideMetadataPrefix(side);
  writePremadeArtworkSourceMetadata(metadata, prefix, design, template, side);
}

/**
 * Approximate on-mockup footprint for a premade side from stored overlay
 * scale (width %). Uses a square box so tall art is not under-priced as
 * "small". Missing scale → null → derive treats that side as large.
 */
function premadeSideFootprint(
  design: ProductDesignTemplate,
  side: ProductSide,
  productType: ProductType,
): TshirtContentFootprint | null {
  if (!getDesignSides(design).includes(side)) return null;

  if (design.kind === 'text' && side === design.defaultSide) {
    const scale =
      design.textStyle?.photoScale ?? design.textStyle?.textSize ?? null;
    if (scale == null) return null;
    return { width: scale, height: scale };
  }

  const placement = resolveOverlayPlacementForSide(design, side, productType);
  return { width: placement.scale, height: placement.scale };
}

/**
 * Auto print package for a ready-made design (no live DOM measure).
 * Classifies each side via overlay/photo scale vs the small chest zone —
 * same thresholds as the customizer.
 */
export function getPremadePrintPackage(
  design: ProductDesignTemplate,
  productType: ProductType = 't-shirt',
): TshirtPrintPackage {
  const sides = getDesignSides(design);
  const hasFront = sides.includes('front');
  const hasBack = sides.includes('back');

  return deriveTshirtPrintPackage({
    hasFrontContent: hasFront,
    hasBackContent: hasBack,
    frontFootprint: hasFront
      ? premadeSideFootprint(design, 'front', productType)
      : null,
    backFootprint: hasBack
      ? premadeSideFootprint(design, 'back', productType)
      : null,
  });
}

export function getPremadeTshirtPrintPackage(
  design: ProductDesignTemplate,
): TshirtPrintPackage {
  return getPremadePrintPackage(design, 't-shirt');
}

export function getPremadeDesignUnitPrice(
  product: Product,
  design: ProductDesignTemplate,
  size?: string,
): number {
  if (isTshirtProduct(product)) {
    return getTshirtUnitPrice(getPremadeTshirtPrintPackage(design), product);
  }
  if (isBagProduct(product)) {
    return getBagUnitPrice(true);
  }
  if (isDrinkwareProduct(product)) {
    const tier = classifyDrinkwarePrintTierFromTemplate(product, design);
    return getDrinkwareUnitPrice(product, tier);
  }
  if (isHoodieProduct(product)) {
    return getHoodieUnitPrice(
      product,
      size,
      getPremadePrintPackage(design, 'hoodie'),
    );
  }
  if (isBodysuitProduct(product)) {
    return getBodysuitUnitPrice(product);
  }
  return product.basePrice;
}

export function buildPremadeDesignOrderMetadata({
  product,
  design,
  color,
  size,
}: {
  product: Product;
  design: ProductDesignTemplate;
  color: string;
  size?: string;
}): Record<string, string | number | boolean> {
  const sides = getDesignSides(design);
  const activeSide = getInitialCustomizerSide(design);
  const sideDesignMap = sideDesignsFromTemplate(design, product, color);

  const metadata: Record<string, string | number | boolean> = {
    productId: product.id,
    color,
    designTemplateId: design.id,
    designKind: design.kind,
    designSide: activeSide,
    activeSide,
    isCustomized: Object.keys(sideDesignMap).length > 0,
  };

  if (isTshirtProduct(product)) {
    metadata.printPackage = getPremadeTshirtPrintPackage(design);
  } else if (isHoodieProduct(product)) {
    metadata.printPackage = getPremadePrintPackage(design, 'hoodie');
  }

  if (sides.length > 1) {
    metadata.designSides = sides.join(',');
  }

  if (size) metadata.size = size;

  for (const side of sides) {
    const sideDesign = sideDesignMap[side];
    if (sideDesign) {
      writeSideDesignMetadataWithTemplate(
        metadata,
        side,
        sideDesign,
        design,
      );
    }
  }

  return metadata;
}

export function getPremadeDesignOrderPreview(
  product: Product,
  design: ProductDesignTemplate,
  color: string,
): string {
  if (isImageDesignTemplate(design) && design.image) {
    return design.image;
  }

  return (
    getProductMockup(product, color, design.defaultSide) ?? product.image
  );
}

function sidePreviewFieldForSide(
  side: ProductSide,
): keyof Pick<
  CartItem,
  'designPreview' | 'backDesignPreview' | 'leftDesignPreview' | 'rightDesignPreview'
> {
  switch (side) {
    case 'back':
      return 'backDesignPreview';
    case 'left':
      return 'leftDesignPreview';
    case 'right':
      return 'rightDesignPreview';
    default:
      return 'designPreview';
  }
}

export function buildPremadeDesignCartPayload({
  product,
  design,
  color,
  size,
  name,
  quantity = 1,
  capturedPreview,
  capturedSidePreviews,
  unitPriceOverride,
}: {
  product: Product;
  design: ProductDesignTemplate;
  color: string;
  size?: string;
  name: string;
  /** @deprecated Ignored — unit price is derived from product + print package. */
  price?: number;
  /** When set (e.g. family pack bundle discount), overrides computed unit price. */
  unitPriceOverride?: number;
  quantity?: number;
  capturedPreview?: string;
  /** Drinkware 3D snapshots (left/right profile views). */
  capturedSidePreviews?: Partial<
    Pick<CartItem, 'leftDesignPreview' | 'rightDesignPreview'>
  >;
}): Omit<CartItem, 'id'> {
  const metadata = buildPremadeDesignOrderMetadata({
    product,
    design,
    color,
    size,
  });
  const activeSide = getInitialCustomizerSide(design);
  const sides = getDesignSides(design);
  const unitPrice =
    unitPriceOverride ?? getPremadeDesignUnitPrice(product, design, size);

  if (capturedSidePreviews?.leftDesignPreview && capturedSidePreviews?.rightDesignPreview) {
    return {
      type: 'product',
      name,
      price: unitPrice,
      quantity,
      metadata,
      designPreview: capturedPreview,
      leftDesignPreview: capturedSidePreviews.leftDesignPreview,
      rightDesignPreview: capturedSidePreviews.rightDesignPreview,
    };
  }

  const preview =
    isImageDesignTemplate(design) && design.image
      ? resolveAssetUrl(design.image)
      : (capturedPreview ??
        getPremadeDesignOrderPreview(product, design, color));
  const previewField = sidePreviewFieldForSide(activeSide);
  const backPreview =
    sides.includes('back') && activeSide !== 'back'
      ? getProductMockup(product, color, 'back') ?? undefined
      : undefined;

  return {
    type: 'product',
    name,
    price: unitPrice,
    quantity,
    metadata,
    [previewField]: preview,
    ...(backPreview ? { backDesignPreview: backPreview } : {}),
  };
}
