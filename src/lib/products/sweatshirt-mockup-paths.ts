import type { Product, ProductColorImages } from '@/lib/data/catalog';
import {
  HOODIE_COLOR_HEXES,
  hoodieMockupSlugForColor,
  type HoodieMockupSlug,
} from '@/lib/products/hoodie-catalog';

export const SWEATSHIRT_STYLES = [
  'crewneck',
  'quarter-zip',
  'full-zip',
] as const;

export type SweatshirtStyle = (typeof SWEATSHIRT_STYLES)[number];

export const SWEATSHIRT_MOCKUP_ASSET_VERSION = 9;

export const SWEATSHIRT_COLOR_HEXES: string[] = [...HOODIE_COLOR_HEXES];

/** Bump when JPG mockups are regenerated. */
export function getSweatshirtMockupPath(
  style: SweatshirtStyle,
  slug: HoodieMockupSlug,
  side: 'front' | 'back',
): string {
  return `/hoodies/${style}/${slug}-${side}.jpg?v=${SWEATSHIRT_MOCKUP_ASSET_VERSION}`;
}

export function buildSweatshirtColorImages(
  style: SweatshirtStyle,
): ProductColorImages {
  const images: ProductColorImages = {};
  for (const hex of HOODIE_COLOR_HEXES) {
    const slug = hoodieMockupSlugForColor(hex);
    images[hex] = {
      front: getSweatshirtMockupPath(style, slug, 'front'),
      back: getSweatshirtMockupPath(style, slug, 'back'),
    };
  }
  return images;
}

export function isSweatshirtStyleProduct(product: Product): boolean {
  return (
    product.id === 'hoodie-crewneck' ||
    product.id === 'hoodie-quarter-zip' ||
    product.id === 'hoodie-full-zip'
  );
}