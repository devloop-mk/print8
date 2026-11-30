import type { CSSProperties } from 'react';
import type {
  Product,
  ProductDesignSideOverlay,
  ProductDesignTemplate,
  ProductSide,
  ProductType,
} from '@/lib/data/catalog';
import { resolveSideOverlayConfig } from '@/lib/products/design-sides';
import {
  getPrintAreaCenter,
  BODYSUIT_PRINT_AREA_INSETS,
  HOODIE_PRINT_AREA_INSETS,
  TSHIRT_PRINT_AREA_INSETS,
} from '@/lib/products/print-area';
import { resolveAssetUrl, resolveCanvasAssetUrl } from '@/lib/storage/asset-url';
import { sanitizeCssHexColor } from '@/lib/security/sanitize-svg';

/**
 * Empirical hoodie scale from admin tuning (median ~28 on a scale-40 tee).
 */
export const HOODIE_FROM_TEE_SCALE_FACTOR = 28 / 40;

/** Old bulk pack defaults that are too large on hoodie mockups. */
const LEGACY_PACK_HOODIE_SCALE_RATIO = 33 / 40;
const BAD_SEED_HOODIE_SCALE = 41;

export type OverlaySvgColors = {
  primary: string;
  secondary?: string;
};

export type OverlayPlacement = {
  position: { x: number; y: number };
  scale: number;
};

const DEFAULT_OVERLAY_POSITION = { x: 50, y: 54 };
/** Default width % — kept under t-shirt print-area width (~47%). */
const DEFAULT_OVERLAY_SCALE = 40;

/**
 * Classic mug catalog photos include the handle on the right, so unwrap-style
 * centers (x≈50, y≈44–46) sit too far right and up on the ceramic wall.
 * One admin-tuned design landed at ~44×53 — use that as the photo center.
 * Wrap-sized art (3D) keeps unwrap coordinates.
 */
const MUG_PHOTO_PRODUCT_IDS = new Set(['mug-classic']);
const MUG_WRAP_SCALE_THRESHOLD = 65;
const MUG_PHOTO_UNWRAP_X = 50;
const MUG_PHOTO_TARGET_X = 44;
const MUG_PHOTO_UNWRAP_Y_MAX = 47;
const MUG_PHOTO_Y_SHIFT = 8;

function roundPlacementCoord(value: number): number {
  return Math.round(value * 10) / 10;
}

function isClassicMugPhotoProduct(productId: string | undefined): boolean {
  return !productId || MUG_PHOTO_PRODUCT_IDS.has(productId);
}

/** Map admin unwrap coordinates onto the classic mug catalog photo wall. */
function shiftClassicMugUnwrapToPhotoWall(
  placement: OverlayPlacement,
): OverlayPlacement {
  let { x, y } = placement.position;
  if (x >= MUG_PHOTO_UNWRAP_X - 2) {
    x = roundPlacementCoord(x - (MUG_PHOTO_UNWRAP_X - MUG_PHOTO_TARGET_X));
  }
  if (y <= MUG_PHOTO_UNWRAP_Y_MAX) {
    y = roundPlacementCoord(y + MUG_PHOTO_Y_SHIFT);
  }

  if (x === placement.position.x && y === placement.position.y) {
    return placement;
  }

  return {
    scale: placement.scale,
    position: { x, y },
  };
}

/** Shift spot overlays from unwrap coords onto the mug-classic photo wall. */
export function adjustClassicMugPhotoPlacement(
  placement: OverlayPlacement,
  productType: ProductType,
  productId?: string,
): OverlayPlacement {
  if (productType !== 'mug') return placement;
  if (!isClassicMugPhotoProduct(productId)) return placement;
  if (placement.scale >= MUG_WRAP_SCALE_THRESHOLD) return placement;

  return shiftClassicMugUnwrapToPhotoWall(placement);
}

/** Patch / window mugs use a different print zone on the photo. */
const MUG_CATALOG_PHOTO_SKIP = new Set(['mug-red-patch', 'mug-window-blue']);

type MugCatalogPhotoTweak = { x: number; y: number; scale: number };

/** Extra offset vs mug-classic photo after unwrap remap (catalog cards only). */
function resolveMugCatalogPhotoTweak(productId: string): MugCatalogPhotoTweak {
  if (productId.startsWith('mug-inner-')) {
    return { x: 0, y: 0, scale: 1 };
  }
  if (
    productId === 'mug-gold-handle' ||
    productId === 'mug-chrome-handle' ||
    productId === 'mug-football-handle'
  ) {
    return { x: -0.5, y: -1, scale: 0.92 };
  }
  if (productId === 'mug-cork-lid' || productId === 'mug-heart-handle') {
    return { x: 0, y: -5, scale: 1 };
  }
  if (productId.startsWith('mug-inside-')) {
    return { x: 0, y: -3, scale: 0.94 };
  }
  return { x: 0, y: -1, scale: 0.95 };
}

/**
 * Storefront catalog / designs grid: admin placement is tuned on mug-classic;
 * other side-photo mugs remap unwrap coords then apply a light per-style tweak.
 */
export function adjustMugCatalogPhotoPlacement(
  placement: OverlayPlacement,
  productType: ProductType,
  productId: string | undefined,
): OverlayPlacement {
  if (productType !== 'mug' || !productId) return placement;
  if (placement.scale >= MUG_WRAP_SCALE_THRESHOLD) return placement;
  if (MUG_CATALOG_PHOTO_SKIP.has(productId)) return placement;
  if (productId === 'mug-classic') return placement;

  const remapped = shiftClassicMugUnwrapToPhotoWall(placement);
  const tweak = resolveMugCatalogPhotoTweak(productId);

  return {
    scale: roundPlacementCoord(remapped.scale * tweak.scale),
    position: {
      x: roundPlacementCoord(remapped.position.x + tweak.x),
      y: roundPlacementCoord(remapped.position.y + tweak.y),
    },
  };
}

/** @deprecated Use {@link adjustMugCatalogPhotoPlacement} */
export function adjustMugCorkLidCatalogPhotoPlacement(
  placement: OverlayPlacement,
  productId: string | undefined,
): OverlayPlacement {
  return adjustMugCatalogPhotoPlacement(placement, 'mug', productId);
}

/**
 * Shared overlay layer look — cards, PDP, customizer, admin, and captures
 * must use the same positioning model (width % of mockup, no max-size caps).
 */
export const DESIGN_OVERLAY_LAYER_CLASS =
  'pointer-events-none absolute z-[2] object-contain';

export function getDesignOverlayLayerStyle(
  placement: OverlayPlacement,
): CSSProperties {
  return {
    left: `${placement.position.x}%`,
    top: `${placement.position.y}%`,
    width: `${placement.scale}%`,
    transform: 'translate(-50%, -50%)',
  };
}

function templateIncludesTeeAndHoodie(
  productTypes: ProductType[] | undefined,
): boolean {
  if (!productTypes?.length) return false;
  return productTypes.includes('t-shirt') && productTypes.includes('hoodie');
}

/** Derive hoodie placement from a tee-tuned base using print-area geometry. */
export function deriveHoodiePlacementFromTeeBase(
  base: OverlayPlacement,
): OverlayPlacement {
  const hoodieCenter = getPrintAreaCenter(HOODIE_PRINT_AREA_INSETS);
  const teeCenter = getPrintAreaCenter(TSHIRT_PRINT_AREA_INSETS);

  return {
    scale: Math.max(
      12,
      Math.round(base.scale * HOODIE_FROM_TEE_SCALE_FACTOR),
    ),
    position: {
      x: base.position.x,
      y: Math.round(base.position.y + (hoodieCenter.y - teeCenter.y)),
    },
  };
}

/** Derive bodysuit placement from a tee/hoodie-tuned base using print-area geometry. */
export function deriveBodysuitPlacementFromGarmentBase(
  base: OverlayPlacement,
): OverlayPlacement {
  const bodysuitCenter = getPrintAreaCenter(BODYSUIT_PRINT_AREA_INSETS);
  const teeCenter = getPrintAreaCenter(TSHIRT_PRINT_AREA_INSETS);

  return {
    scale: Math.max(
      12,
      Math.round(base.scale * HOODIE_FROM_TEE_SCALE_FACTOR),
    ),
    position: {
      x: base.position.x,
      y: Math.round(base.position.y + (bodysuitCenter.y - teeCenter.y)),
    },
  };
}

function legacyPackHoodieScaleForBase(baseScale: number): number {
  return Math.round(baseScale * LEGACY_PACK_HOODIE_SCALE_RATIO);
}

function isBadDefaultHoodieOverride(
  base: OverlayPlacement,
  override: { scale?: number; position?: { x: number; y: number } },
): boolean {
  if (override.scale === undefined) return false;

  // Keep admin-tuned hoodie sizes (user bulk-fixed ~24–32 on scale-40 tees).
  if (override.scale <= 32 && override.scale < base.scale * 0.85) {
    return false;
  }

  if (override.scale >= base.scale) return true;
  if (override.scale === BAD_SEED_HOODIE_SCALE) return true;
  if (override.scale === legacyPackHoodieScaleForBase(base.scale)) return true;
  if (override.scale >= 33) return true;

  return false;
}

function resolvePlacementWithProductType(
  base: OverlayPlacement,
  productType: ProductType,
  overlayByProductType:
    | Partial<Record<ProductType, { position?: { x: number; y: number }; scale?: number }>>
    | undefined,
  productTypes: ProductType[] | undefined,
  productId?: string,
  overlayByProductId?:
    | Partial<Record<string, { position?: { x: number; y: number }; scale?: number }>>
    | undefined,
): OverlayPlacement {
  let resolved: OverlayPlacement;

  if (productId && overlayByProductId?.[productId]) {
    const productOverride = overlayByProductId[productId];
    resolved = {
      position: productOverride.position ?? base.position,
      scale: productOverride.scale ?? base.scale,
    };
  } else if (
    productType === 'hoodie' &&
    templateIncludesTeeAndHoodie(productTypes)
  ) {
    const typeOverride = overlayByProductType?.hoodie;
    if (typeOverride && !isBadDefaultHoodieOverride(base, typeOverride)) {
      resolved = {
        position: typeOverride.position ?? base.position,
        scale: typeOverride.scale ?? base.scale,
      };
    } else {
      resolved = deriveHoodiePlacementFromTeeBase(base);
    }
  } else if (
    productType === 'bodysuit' &&
    productTypes?.includes('bodysuit')
  ) {
    const typeOverride = overlayByProductType?.bodysuit;
    if (typeOverride) {
      resolved = {
        position: typeOverride.position ?? base.position,
        scale: typeOverride.scale ?? base.scale,
      };
    } else {
      resolved = deriveBodysuitPlacementFromGarmentBase(base);
    }
  } else {
    const typeOverride = overlayByProductType?.[productType];
    resolved = typeOverride
      ? {
          position: typeOverride.position ?? base.position,
          scale: typeOverride.scale ?? base.scale,
        }
      : base;
  }

  return adjustClassicMugPhotoPlacement(resolved, productType, productId);
}

export function resolveOverlayPlacement(
  template: Pick<
    ProductDesignTemplate,
    | 'overlayPosition'
    | 'overlayScale'
    | 'overlayByProductType'
    | 'overlayByProductId'
    | 'productTypes'
  >,
  productOrType: Product | ProductType,
): OverlayPlacement {
  const productType =
    typeof productOrType === 'string' ? productOrType : productOrType.type;
  const productId =
    typeof productOrType === 'string' ? undefined : productOrType.id;

  const base: OverlayPlacement = {
    position: template.overlayPosition ?? DEFAULT_OVERLAY_POSITION,
    scale: template.overlayScale ?? DEFAULT_OVERLAY_SCALE,
  };

  return resolvePlacementWithProductType(
    base,
    productType,
    template.overlayByProductType,
    template.productTypes,
    productId,
    template.overlayByProductId,
  );
}

export function resolveSideOverlayPlacement(
  config: Pick<
    ProductDesignSideOverlay,
    | 'overlayPosition'
    | 'overlayScale'
    | 'overlayByProductType'
    | 'overlayByProductId'
  >,
  productOrType: Product | ProductType,
  productTypes?: ProductType[],
): OverlayPlacement {
  const productType =
    typeof productOrType === 'string' ? productOrType : productOrType.type;
  const productId =
    typeof productOrType === 'string' ? undefined : productOrType.id;

  const base: OverlayPlacement = {
    position: config.overlayPosition ?? DEFAULT_OVERLAY_POSITION,
    scale: config.overlayScale ?? DEFAULT_OVERLAY_SCALE,
  };

  return resolvePlacementWithProductType(
    base,
    productType,
    config.overlayByProductType,
    productTypes,
    productId,
    config.overlayByProductId,
  );
}

export function resolveOverlayPlacementForSide(
  template: ProductDesignTemplate,
  side: ProductSide,
  productOrType: Product | ProductType,
): OverlayPlacement {
  const config = resolveSideOverlayConfig(template, side);
  if (config) {
    return resolveSideOverlayPlacement(
      config,
      productOrType,
      template.productTypes,
    );
  }
  return resolveOverlayPlacement(template, productOrType);
}

export function normalizeHex(hex: string): string {
  const value = hex.trim().toLowerCase();
  if (!value.startsWith('#')) return `#${value}`;
  return value.length === 4
    ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
    : value;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHex(hex).slice(1);
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6);

  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

const LIGHT_INK = '#F4EDE4';
const DARK_INK = '#1C1917';

export function isDarkShirtColor(shirtColor: string): boolean {
  return relativeLuminance(shirtColor) < 0.35;
}

export function suggestInkForShirt(shirtColor: string): string {
  return isDarkShirtColor(shirtColor) ? LIGHT_INK : DARK_INK;
}

export function ensureInkContrast(ink: string, shirtColor: string): string {
  if (contrastRatio(ink, shirtColor) >= 2.8) return ink;
  return suggestInkForShirt(shirtColor);
}

export function inksHaveLowContrast(ink: string, shirtColor: string): boolean {
  return contrastRatio(ink, shirtColor) < 2.8;
}

export function applySvgInkColors(
  svgText: string,
  colors: OverlaySvgColors,
): string {
  const primary = sanitizeCssHexColor(colors.primary);
  const secondary = sanitizeCssHexColor(
    colors.secondary ?? colors.primary,
    primary,
  );
  const styleBlock = `<style>:root,svg{--ink-primary:${primary};--ink-secondary:${secondary}}</style>`;

  if (svgText.includes('--ink-primary')) {
    return svgText
      .replace(/--ink-primary:\s*[^;}"']+/g, `--ink-primary:${primary}`)
      .replace(/--ink-secondary:\s*[^;}"']+/g, `--ink-secondary:${secondary}`);
  }

  if (svgText.includes('<defs>')) {
    return svgText.replace('<defs>', `<defs>${styleBlock}`);
  }

  return svgText.replace(/<svg([^>]*)>/i, `<svg$1>${styleBlock}`);
}

export async function fetchRecoloredSvgBlobUrl(
  svgPath: string,
  colors: OverlaySvgColors,
): Promise<string> {
  const response = await fetch(resolveCanvasAssetUrl(svgPath));
  const svgText = await response.text();
  const tinted = applySvgInkColors(svgText, colors);
  const blob = new Blob([tinted], { type: 'image/svg+xml' });
  return URL.createObjectURL(blob);
}

function pickOverlayColorVariantRaw(
  template: Pick<ProductDesignTemplate, 'overlayColorVariants' | 'overlayImage'>,
  shirtColor: string,
): string | null {
  if (!template.overlayColorVariants) {
    return template.overlayImage ?? null;
  }

  const normalized = normalizeHex(shirtColor);
  const direct = template.overlayColorVariants[normalized];
  if (direct) return direct;

  const shirtLum = relativeLuminance(normalized);
  const darkFallback =
    template.overlayColorVariants['#000000'] ??
    template.overlayColorVariants['#1f2937'];
  const lightFallback = template.overlayColorVariants['#ffffff'];

  if (shirtLum < 0.35 && darkFallback) return darkFallback;
  if (shirtLum >= 0.35 && lightFallback) return lightFallback;

  return template.overlayImage ?? Object.values(template.overlayColorVariants)[0] ?? null;
}

export function resolveOverlayColorVariant(
  template: Pick<ProductDesignTemplate, 'overlayColorVariants' | 'overlayImage'>,
  shirtColor: string,
): string | null {
  return resolveComposableOverlayUrl(
    pickOverlayColorVariantRaw(template, shirtColor),
  );
}

/**
 * Raster URL for one side of the customizer.
 * Uses only artwork stored on that side. A text-only front must not inherit
 * the template graphic that is placed on the other side.
 */
export function resolveDisplayOverlayRasterUrl(
  design: {
    overlayRaster?: string | null;
    overlayColorVariants?: Record<string, string> | null;
  },
  _template: ProductDesignTemplate | null | undefined,
  shirtColor: string,
): string | null {
  const raster = resolveComposableOverlayUrl(design.overlayRaster);
  if (raster) return raster;

  if (
    design.overlayColorVariants &&
    Object.keys(design.overlayColorVariants).length > 0
  ) {
    const normalizedVariants = Object.fromEntries(
      Object.entries(design.overlayColorVariants).map(([key, value]) => [
        normalizeHex(key),
        value,
      ]),
    );
    return resolveOverlayColorVariant(
      {
        overlayColorVariants: normalizedVariants,
        overlayImage: design.overlayRaster ?? undefined,
      },
      shirtColor,
    );
  }

  return null;
}

/** @deprecated Streetwear catalog webps are design artwork, not full-shirt mockups. */
export function isMarketingShirtMockupOverlay(path: string | undefined): boolean {
  return isStreetwearCatalogOverlay(path);
}

/** Streetwear catalog webp under `/NEW_DESIGNS/streetwear/` (design art, not a garment). */
export function isStreetwearCatalogOverlay(
  path: string | undefined,
): boolean {
  return Boolean(
    path &&
      path.includes('/NEW_DESIGNS/streetwear/') &&
      path.endsWith('.webp'),
  );
}

/** @deprecated Prefer `isStreetwearCatalogOverlay` — these assets are overlays, not mockups. */
export function isStreetwearMarketingOverlay(
  path: string | undefined,
): boolean {
  return isStreetwearCatalogOverlay(path);
}

/**
 * Raw overlay artwork URL for in-browser compositing (`crossOrigin="anonymous"`).
 * Print masters on public `.r2.dev` have no CORS headers, so this always
 * returns a same-origin URL (catalog proxy or optimized image).
 */
export function resolveComposableOverlayUrl(
  path: string | null | undefined,
): string | null {
  if (!path) return null;

  const normalized = path.replace(/^\//, '');
  if (normalized.startsWith('masters/')) {
    if (!arePrintMasterAssetsAvailable()) return null;
  }

  return resolveCanvasAssetUrl(path);
}

/**
 * True when transparent print masters can be loaded (local /api/masters in
 * development, or CDN in production). Masters are ~GB and are not shipped in
 * the Vercel bundle.
 */
export function arePrintMasterAssetsAvailable(): boolean {
  if (process.env.NEXT_PUBLIC_ASSETS_CDN_URL?.replace(/\/$/, '')) {
    return true;
  }
  return process.env.NODE_ENV === 'development';
}

/**
 * @deprecated Streetwear webps are layered on the blank shirt via
 * `getDesignCompositeOverlayUrl` — do not use them as a garment replacement.
 */
export function getStreetwearMarketingMockupUrl(
  design: Pick<ProductDesignTemplate, 'overlayImage'>,
): string | null {
  if (!design.overlayImage || !isStreetwearCatalogOverlay(design.overlayImage)) {
    return null;
  }
  return resolveAssetUrl(design.overlayImage);
}

/**
 * Design artwork layered on the selectable shirt mockup in the browser.
 * Prefers the catalog overlay (same-origin CORS proxy) over print masters —
 * public `.r2.dev` master PNGs cannot be loaded with `crossOrigin="anonymous"`.
 * Order production still reads `printMasterImage` server-side from R2.
 *
 * Use {@link getDesignPreviewOverlayUrl} for catalog / PDP on-screen previews.
 */
export function getDesignCompositeOverlayUrl(
  design: Pick<
    ProductDesignTemplate,
    'printMasterImage' | 'overlayImage' | 'overlaySvg'
  >,
): string | null {
  if (design.overlayImage) {
    return resolveCanvasAssetUrl(design.overlayImage);
  }

  if (design.printMasterImage && arePrintMasterAssetsAvailable()) {
    return resolveCanvasAssetUrl(design.printMasterImage);
  }

  return null;
}

const CATALOG_PREVIEW_IMAGE_WIDTHS = [256, 384, 640, 750, 828, 1080] as const;

export type CatalogPreviewImageWidth =
  (typeof CATALOG_PREVIEW_IMAGE_WIDTHS)[number];

/**
 * Web overlay for cards and product views — never print masters, and not the
 * `/api/catalog` CORS proxy (that streams the full PNG through Vercel origin).
 */
export function getDesignPreviewOverlayUrl(
  design: Pick<
    ProductDesignTemplate,
    'overlayImage' | 'overlaySvg' | 'overlayColorVariants'
  >,
  shirtColor?: string,
): string | null {
  if (shirtColor) {
    const variant = pickOverlayColorVariantRaw(design, shirtColor);
    if (variant) return resolveAssetUrl(variant);
  }
  if (design.overlayImage) {
    return resolveAssetUrl(design.overlayImage);
  }
  if (design.overlaySvg) {
    return resolveAssetUrl(design.overlaySvg);
  }
  return null;
}

/** Next.js image optimizer URL so the browser never downloads a print-size PNG. */
export function toOptimizedCatalogImageUrl(
  src: string,
  width: CatalogPreviewImageWidth = 640,
): string {
  if (
    !src ||
    src.startsWith('blob:') ||
    src.startsWith('data:') ||
    src.startsWith('/_next/image')
  ) {
    return src;
  }

  const pathOnly = src.split('?')[0] ?? src;
  if (pathOnly.toLowerCase().endsWith('.svg')) return src;

  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

export function isRecolorableOverlayTemplate(
  template: ProductDesignTemplate,
): boolean {
  return Boolean(template.overlaySvg && template.overlayRecolor);
}

export function hasOverlayColorVariants(
  template: ProductDesignTemplate,
): boolean {
  return Boolean(
    template.overlayColorVariants &&
      Object.keys(template.overlayColorVariants).length > 0,
  );
}

/** Static artwork URL for catalog cards, search thumbs, etc. */
export function getProductDesignThumbnail(
  template: ProductDesignTemplate,
  shirtColor?: string,
): string | undefined {
  if (template.image) return resolveAssetUrl(template.image);

  if (shirtColor) {
    const variant = resolveOverlayColorVariant(template, shirtColor);
    if (variant) return variant;
  }

  if (template.overlayImage) return template.overlayImage;

  if (template.overlayColorVariants) {
    const recommended = template.recommendedColor
      ? template.overlayColorVariants[template.recommendedColor]
      : undefined;
    if (recommended) return recommended;

    const values = Object.values(template.overlayColorVariants);
    if (values.length > 0) return values[0];
  }

  if (template.overlaySvg) return template.overlaySvg;

  return undefined;
}
