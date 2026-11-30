import type { Product, ProductColorImages } from '@/lib/data/catalog';

/** Siva, crna, teget, bela, plava mastilo, crvena, zelena (C.K. 12) */
export const HOODIE_COLOR_GRAY = '#6b7280';
export const HOODIE_COLOR_BLACK = '#1c1a1d';
export const HOODIE_COLOR_NAVY = '#1e293b';
export const HOODIE_COLOR_WHITE = '#ffffff';
export const HOODIE_COLOR_INK = '#0f287c';
export const HOODIE_COLOR_RED = '#dc2626';
/** Olive / military green — supplier swatch C.K. 12 */
export const HOODIE_COLOR_OLIVE = '#3a3c1f';

export const HOODIE_COLOR_HEXES: string[] = [
  HOODIE_COLOR_GRAY,
  HOODIE_COLOR_BLACK,
  HOODIE_COLOR_NAVY,
  HOODIE_COLOR_WHITE,
  HOODIE_COLOR_INK,
  HOODIE_COLOR_RED,
  HOODIE_COLOR_OLIVE,
];

/** Catalog JPG basename under public/hoodies (generated or per-style). */
export const HOODIE_MOCKUP_SLUGS = [
  'siva',
  'crna',
  'teget',
  'bela',
  'mastilo',
  'crvena',
  'zelena',
] as const;

export type HoodieMockupSlug = (typeof HOODIE_MOCKUP_SLUGS)[number];

const HEX_TO_MOCKUP_SLUG: Record<string, HoodieMockupSlug> = {
  [HOODIE_COLOR_GRAY]: 'siva',
  [HOODIE_COLOR_BLACK]: 'crna',
  [HOODIE_COLOR_NAVY]: 'teget',
  [HOODIE_COLOR_WHITE]: 'bela',
  [HOODIE_COLOR_INK]: 'mastilo',
  [HOODIE_COLOR_RED]: 'crvena',
  [HOODIE_COLOR_OLIVE]: 'zelena',
};

export function hoodieMockupSlugForColor(hex: string): HoodieMockupSlug {
  const normalized = hex.trim().toLowerCase();
  return HEX_TO_MOCKUP_SLUG[normalized] ?? 'crna';
}

export const HOODIE_SIZES = [
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL',
  '4XL',
  '5XL',
  '6XL',
] as const;

export type HoodieSize = (typeof HOODIE_SIZES)[number];

const WHITE_SIDES = {
  front: '/hoodies/hoodie-white.jpg',
  back: '/hoodies/hoodie-white-back.jpg',
} as const;

const HOODIE_GENERATED_MOCKUP_VERSION = 9;
const HOODIE_ZIP_HOOD_MOCKUP_VERSION = 4;

function generatedHoodieSides(slug: string) {
  const version = `?v=${HOODIE_GENERATED_MOCKUP_VERSION}`;
  return {
    front: `/hoodies/generated/hoodie-${slug}-front.jpg${version}`,
    back: `/hoodies/generated/hoodie-${slug}-back.jpg${version}`,
  };
}

function zipHoodSides(slug: string) {
  const version = `?v=${HOODIE_ZIP_HOOD_MOCKUP_VERSION}`;
  return {
    front: `/hoodies/zip-hood/${slug}-front.jpg${version}`,
    back: `/hoodies/zip-hood/${slug}-back.jpg${version}`,
  };
}

/** Full-zip hoodie — separate mockups from kangaroo pullover. */
export function buildHoodieZipHoodColorImages(): ProductColorImages {
  return {
    [HOODIE_COLOR_WHITE]: zipHoodSides('bela'),
    [HOODIE_COLOR_GRAY]: zipHoodSides('siva'),
    [HOODIE_COLOR_BLACK]: zipHoodSides('crna'),
    [HOODIE_COLOR_NAVY]: zipHoodSides('teget'),
    [HOODIE_COLOR_RED]: zipHoodSides('crvena'),
    [HOODIE_COLOR_INK]: zipHoodSides('mastilo'),
    [HOODIE_COLOR_OLIVE]: zipHoodSides('zelena'),
  };
}

/** New catalog photos per swatch. The original white blank is unchanged. */
export function buildHoodieBasicColorImages(): ProductColorImages {
  return {
    [HOODIE_COLOR_WHITE]: WHITE_SIDES,
    [HOODIE_COLOR_GRAY]: generatedHoodieSides('siva'),
    [HOODIE_COLOR_BLACK]: generatedHoodieSides('crna'),
    [HOODIE_COLOR_NAVY]: generatedHoodieSides('teget'),
    [HOODIE_COLOR_RED]: generatedHoodieSides('crvena'),
    [HOODIE_COLOR_INK]: generatedHoodieSides('mastilo'),
    [HOODIE_COLOR_OLIVE]: generatedHoodieSides('zelena'),
  };
}

export function isHoodieProduct(product: Product): boolean {
  return product.type === 'hoodie';
}

export function isWhiteHoodedKangaroo(
  product: Product,
  color: string,
): boolean {
  return product.id === 'hoodie-basic' && color.trim().toLowerCase() === HOODIE_COLOR_WHITE;
}