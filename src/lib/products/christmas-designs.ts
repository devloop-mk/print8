import {
  products,
  type Product,
  type ProductDesignTemplate,
  type ProductType,
} from '@/lib/data/catalog';
import { christmasBabyPackTemplates } from '@/lib/data/christmas-baby-pack';
import { christmasGiftPackTemplates } from '@/lib/data/christmas-gift-pack';
import { christmasFamilyDesignTemplates } from '@/lib/data/christmas-family-designs';
import { getChristmasFamilyPackTemplates } from '@/lib/data/christmas-family-pack';
import { getChristmasGiftSetPackTemplates } from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignCatalogEntry } from '@/lib/products/design-catalog';

export const CHRISTMAS_BABY_COLLECTION = 'christmas-baby';
export const CHRISTMAS_GIFT_COLLECTION = 'christmas';
export const CHRISTMAS_BODYSUIT_PRODUCT_ID = 'bodysuit-basic';

/** Christmas archive: bodysuit rows are long — preview count before “see all”. */
export const CHRISTMAS_BODYSUIT_ARCHIVE_PREVIEW_COUNT = 8;

/** Mobile: family packs shown before “see all” (1-col full width). */
export const CHRISTMAS_FAMILY_PACK_MOBILE_PREVIEW_COUNT = 2;

/** Mobile: gift set packs shown before “see all”. */
export const CHRISTMAS_GIFT_SET_PACK_MOBILE_PREVIEW_COUNT = 2;

const CHRISTMAS_GROUP_ORDER: readonly ProductType[] = [
  'bodysuit',
  'hoodie',
  'mug',
  'bag',
];

/**
 * Homepage mix: four bodysuits, two hoodies, one mug, one bag.
 * Each id is locked to that product in the catalog.
 */
export const CHRISTMAS_HOME_FEATURED_IDS = [
  'baby-xmas-first',
  'baby-xmas-lara',
  'baby-xmas-santa-baby',
  'baby-xmas-jingle',
  'xmas-hoodie-2027',
  'xmas-hoodie-happy',
  'xmas-mug-merry',
  'xmas-bag-jana',
] as const;

export function getChristmasDesignTemplates(): readonly ProductDesignTemplate[] {
  return [
    ...christmasBabyPackTemplates,
    ...christmasGiftPackTemplates,
    ...christmasFamilyDesignTemplates,
  ];
}

export function getChristmasFamilyPacks() {
  return getChristmasFamilyPackTemplates();
}

export function getChristmasGiftSetPacks() {
  return getChristmasGiftSetPackTemplates();
}

function productForDesign(design: ProductDesignTemplate): Product | undefined {
  const lockedId = design.productIds?.[0];
  if (lockedId) {
    const locked = products.find((product) => product.id === lockedId);
    if (locked) return locked;
  }
  const type = design.productTypes[0];
  return products.find((product) => product.type === type);
}

function designWithAdminPlacement(
  design: ProductDesignTemplate,
  mergedById?: ReadonlyMap<string, ProductDesignTemplate>,
): ProductDesignTemplate {
  return mergedById?.get(design.id) ?? design;
}

export function getChristmasCatalogEntries(
  merged?: readonly ProductDesignTemplate[],
): ProductDesignCatalogEntry[] {
  const mergedById = merged
    ? new Map(merged.map((design) => [design.id, design]))
    : undefined;
  return getChristmasDesignTemplates().flatMap((design) => {
    const product = productForDesign(design);
    if (!product) return [];
    return [
      {
        design: designWithAdminPlacement(design, mergedById),
        products: [product],
      },
    ];
  });
}

export type ChristmasShowcaseItem = {
  design: ProductDesignTemplate;
  product: Product;
};

export function getChristmasHomeShowcase(
  merged?: readonly ProductDesignTemplate[],
): ChristmasShowcaseItem[] {
  const byId = new Map(
    getChristmasCatalogEntries(merged).map((entry) => [entry.design.id, entry]),
  );
  return CHRISTMAS_HOME_FEATURED_IDS.flatMap((id) => {
    const entry = byId.get(id);
    const product = entry?.products[0];
    if (!entry || !product) return [];
    return [{ design: entry.design, product }];
  });
}

export function groupChristmasCatalogEntries(
  entries: ProductDesignCatalogEntry[],
): { type: ProductType; entries: ProductDesignCatalogEntry[] }[] {
  return CHRISTMAS_GROUP_ORDER.flatMap((type) => {
    const group = entries.filter((entry) => entry.design.productTypes[0] === type);
    if (group.length === 0) return [];
    return [{ type, entries: group }];
  });
}
