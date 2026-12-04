import type { ProductDesignTemplate } from '@/lib/data/catalog';

const HOODIE = {
  overlayScale: 28,
  overlayPosition: { x: 52, y: 45 },
  overlayByProductType: {
    hoodie: { scale: 28, position: { x: 52, y: 45 } },
  },
  overlayByProductId: {
    'hoodie-basic': { scale: 28, position: { x: 52, y: 45 } },
  },
} as const;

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

const BASE = '/designs/christmas-family';

function hoodieDesign(
  id: string,
  file: string,
  titleMk: string,
  titleEn: string,
  recommendedColor: string,
): ProductDesignTemplate {
  return {
    id,
    kind: 'overlay',
    category: 'image-designs',
    productTypes: ['hoodie'],
    productIds: ['hoodie-basic'],
    nameKey: id,
    titleMk,
    titleEn,
    overlayImage: `${BASE}/${file}`,
    ...HOODIE,
    recommendedColor,
    defaultSide: 'front',
    collection: 'christmas',
  };
}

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
    productIds: ['bodysuit-basic', 'bodysuit-long-sleeve'],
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

export const christmasFamilyDesignTemplates: ProductDesignTemplate[] = [
  hoodieDesign('xmas-family-santa-dad', 'pack1-dad.png', 'DAD — Santa (татко)', 'DAD — Santa (dad)', '#6b7280'),
  hoodieDesign('xmas-family-santa-mom', 'pack1-mom.png', 'MOM — Santa (мајка)', 'MOM — Santa (mom)', '#6b7280'),
  bodysuitDesign('xmas-family-santa-baby', 'pack1-baby.png', 'MINI — Santa (бебе)', 'MINI — Santa (baby)'),
  hoodieDesign('xmas-family-first-mom', 'pack2-mom.png', 'My first Christmas as a mom', 'My first Christmas as a mom', '#1C1A1D'),
  hoodieDesign('xmas-family-first-dad', 'pack2-dad.png', 'My first Christmas as a dad', 'My first Christmas as a dad', '#1C1A1D'),
  bodysuitDesign('xmas-family-first-baby', 'pack2-baby.png', 'My first Christmas (бебе)', 'My first Christmas (baby)'),
  hoodieDesign('xmas-family-reindeer-dad', 'pack3-dad.png', 'Reindeer — DADDY', 'Reindeer — DADDY', '#1C1A1D'),
  hoodieDesign('xmas-family-reindeer-mom', 'pack3-mom.png', 'Reindeer — MUMMY', 'Reindeer — MUMMY', '#1C1A1D'),
  bodysuitDesign('xmas-family-reindeer-baby', 'pack3-baby.png', 'Reindeer — бебе', 'Reindeer — baby'),
];
