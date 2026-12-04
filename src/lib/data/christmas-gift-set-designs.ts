import type { ProductDesignTemplate } from '@/lib/data/catalog';

const BASE = '/designs/christmas-gift-sets';

const BODYSUIT = {
  overlayScale: 30,
  overlayPosition: { x: 50, y: 50 },
  overlayByProductType: {
    bodysuit: { scale: 30, position: { x: 50, y: 50 } },
  },
  overlayByProductId: {
    'bodysuit-basic': { scale: 30, position: { x: 50, y: 50 } },
    'bodysuit-long-sleeve': { scale: 30, position: { x: 50, y: 50 } },
  },
} as const;

const MUG = {
  overlayScale: 34,
  overlayPosition: { x: 50, y: 48 },
  overlayByProductType: {
    mug: { scale: 34, position: { x: 50, y: 48 } },
  },
  overlayByProductId: {
    'mug-classic': { scale: 34, position: { x: 50, y: 48 } },
  },
} as const;

const BAG = {
  overlayScale: 36,
  overlayPosition: { x: 50, y: 46 },
  overlayByProductType: {
    bag: { scale: 36, position: { x: 50, y: 46 } },
  },
  overlayByProductId: {
    'bag-naturella-natural': { scale: 36, position: { x: 50, y: 46 } },
  },
} as const;

function bodysuitDesign(
  id: string,
  file: string,
  titleMk: string,
  titleEn: string,
): ProductDesignTemplate {
  return {
    id,
    kind: 'overlay',
    category: 'image-designs',
    productTypes: ['bodysuit'],
    productIds: ['bodysuit-long-sleeve'],
    nameKey: id,
    titleMk,
    titleEn,
    overlayImage: `${BASE}/${file}`,
    ...BODYSUIT,
    recommendedColor: '#ffffff',
    defaultSide: 'front',
    collection: 'christmas-baby',
  };
}

function mugDesign(
  id: string,
  file: string,
  titleMk: string,
  titleEn: string,
): ProductDesignTemplate {
  return {
    id,
    kind: 'overlay',
    category: 'image-designs',
    productTypes: ['mug'],
    productIds: ['mug-classic'],
    nameKey: id,
    titleMk,
    titleEn,
    overlayImage: `${BASE}/${file}`,
    ...MUG,
    recommendedColor: '#ffffff',
    defaultSide: 'front',
    collection: 'christmas',
  };
}

function bagDesign(
  id: string,
  file: string,
  titleMk: string,
  titleEn: string,
): ProductDesignTemplate {
  return {
    id,
    kind: 'overlay',
    category: 'image-designs',
    productTypes: ['bag'],
    productIds: ['bag-naturella-natural'],
    nameKey: id,
    titleMk,
    titleEn,
    overlayImage: `${BASE}/${file}`,
    ...BAG,
    recommendedColor: '#E8DCC8',
    defaultSide: 'front',
    collection: 'christmas',
  };
}

export const christmasGiftSetDesignTemplates: ProductDesignTemplate[] = [
  bodysuitDesign('xmas-gift-set-2-bodysuit', 'set2-bodysuit-slatko-sum-kako-kolache.png', 'Слатко сум како колаче — боди', 'Sweet like a cookie — bodysuit'),
  bagDesign('xmas-gift-set-2-bag', 'set2-tote-slatko-sum-kako-kolache.png', 'Слатко сум како колаче — торба', 'Sweet like a cookie — tote'),
  mugDesign('xmas-gift-set-2-mug', 'set2-mug-slatko-sum-kako-kolache.png', 'Слатко сум како колаче — шолја', 'Sweet like a cookie — mug'),
  bodysuitDesign('xmas-gift-set-3-bodysuit', 'set3-bodysuit-christmas-is-happiness-bear.png', 'Christmas is happiness — боди', 'Christmas is happiness — bodysuit'),
  bagDesign('xmas-gift-set-3-bag', 'set3-tote-najslatko-koledarche.png', 'Најслатко коледарче — торба', 'Sweetest little caroler — tote'),
  mugDesign('xmas-gift-set-3-mug', 'set3-mug-teddy-santa-lollipop.png', 'Теди со лизалка — шолја', 'Teddy Santa lollipop — mug'),
  bodysuitDesign('xmas-gift-set-4-bodysuit', 'set4-bodysuit-happy-new-year-2027.png', 'Happy New Year 2027 — боди', 'Happy New Year 2027 — bodysuit'),
  bagDesign('xmas-gift-set-4-bag', 'set4-tote-kolede-e.png', 'Коледе е — торба', 'Kolede season — tote'),
  mugDesign('xmas-gift-set-4-mug', 'set4-mug-merry-christmas-gingerbread.png', 'Merry Christmas — шолја', 'Merry Christmas — mug'),
  bodysuitDesign('xmas-gift-set-5-bodysuit', 'set5-bodysuit-icons-collage.png', 'Божиќен колаж — боди', 'Christmas icon collage — bodysuit'),
  bagDesign('xmas-gift-set-5-bag', 'set5-tote-sreken-bozik.png', 'Среќен Божиќ — торба', 'Merry Christmas — tote'),
  mugDesign('xmas-gift-set-5-mug', 'set5-mug-gingerbread-couple.png', 'Gingerbread пар — шолја', 'Gingerbread couple — mug'),
];