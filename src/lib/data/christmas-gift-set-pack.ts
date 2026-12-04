import type { ProductType } from '@/lib/data/catalog';

export type ChristmasGiftSetMemberRole = 'bag' | 'bodysuit' | 'mug';

export interface ChristmasGiftSetPackMember {
  role: ChristmasGiftSetMemberRole;
  designId: string;
  productId: string;
  productType: ProductType;
  labelEn: string;
  labelMk: string;
  recommendedColor: string;
}

export interface ChristmasGiftSetPackTemplate {
  id: string;
  nameKey: string;
  titleEn: string;
  titleMk: string;
  members: [ChristmasGiftSetPackMember, ChristmasGiftSetPackMember, ChristmasGiftSetPackMember];
  discountPercent: number;
  coverImage: string;
  collection: 'christmas-gift-set-packs';
}

export const CHRISTMAS_GIFT_SET_PACK_DISCOUNT_PERCENT = 10;

const BAG_COLOR = '#E8DCC8';
const WHITE = '#ffffff';

export const christmasGiftSetPackTemplates: ChristmasGiftSetPackTemplate[] = [
  {
    id: 'xmas-gift-set-slatko-kolache',
    coverImage: '/designs/christmas-gift-sets/pack-covers/set2-pack-cover.jpg',
    nameKey: 'christmasGiftSetSlatkoKolache',
    titleEn: 'Gift set — Sweet like a cookie',
    titleMk: 'Подарочен сет — Слатко сум како колаче',
    discountPercent: CHRISTMAS_GIFT_SET_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-gift-set-packs',
    members: [
      { role: 'bag', designId: 'xmas-gift-set-2-bag', productId: 'bag-naturella-natural', productType: 'bag', labelEn: 'Canvas tote', labelMk: 'Платнена торба', recommendedColor: BAG_COLOR },
      { role: 'bodysuit', designId: 'xmas-gift-set-2-bodysuit', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: WHITE },
      { role: 'mug', designId: 'xmas-gift-set-2-mug', productId: 'mug-classic', productType: 'mug', labelEn: 'Ceramic mug', labelMk: 'Керамичка шолја', recommendedColor: WHITE },
    ],
  },
  {
    id: 'xmas-gift-set-najslatko-koledarche',
    coverImage: '/designs/christmas-gift-sets/pack-covers/set3-pack-cover.jpg',
    nameKey: 'christmasGiftSetNajslatko',
    titleEn: 'Gift set — Sweetest caroler',
    titleMk: 'Подарочен сет — Најслатко коледарче',
    discountPercent: CHRISTMAS_GIFT_SET_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-gift-set-packs',
    members: [
      { role: 'bag', designId: 'xmas-gift-set-3-bag', productId: 'bag-naturella-natural', productType: 'bag', labelEn: 'Canvas tote', labelMk: 'Платнена торба', recommendedColor: BAG_COLOR },
      { role: 'bodysuit', designId: 'xmas-gift-set-3-bodysuit', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: WHITE },
      { role: 'mug', designId: 'xmas-gift-set-3-mug', productId: 'mug-classic', productType: 'mug', labelEn: 'Ceramic mug', labelMk: 'Керамичка шолја', recommendedColor: WHITE },
    ],
  },
  {
    id: 'xmas-gift-set-kolede-new-year',
    coverImage: '/designs/christmas-gift-sets/pack-covers/set4-pack-cover.jpg',
    nameKey: 'christmasGiftSetKoledeNy',
    titleEn: 'Gift set — Kolede & New Year',
    titleMk: 'Подарочен сет — Коледе е / Happy New Year',
    discountPercent: CHRISTMAS_GIFT_SET_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-gift-set-packs',
    members: [
      { role: 'bag', designId: 'xmas-gift-set-4-bag', productId: 'bag-naturella-natural', productType: 'bag', labelEn: 'Canvas tote', labelMk: 'Платнена торба', recommendedColor: BAG_COLOR },
      { role: 'bodysuit', designId: 'xmas-gift-set-4-bodysuit', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: WHITE },
      { role: 'mug', designId: 'xmas-gift-set-4-mug', productId: 'mug-classic', productType: 'mug', labelEn: 'Ceramic mug', labelMk: 'Керамичка шолја', recommendedColor: WHITE },
    ],
  },
  {
    id: 'xmas-gift-set-sreken-bozik',
    coverImage: '/designs/christmas-gift-sets/pack-covers/set5-pack-cover.jpg',
    nameKey: 'christmasGiftSetSrekenBozik',
    titleEn: 'Gift set — Merry Christmas',
    titleMk: 'Подарочен сет — Среќен Божиќ',
    discountPercent: CHRISTMAS_GIFT_SET_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-gift-set-packs',
    members: [
      { role: 'bag', designId: 'xmas-gift-set-5-bag', productId: 'bag-naturella-natural', productType: 'bag', labelEn: 'Canvas tote', labelMk: 'Платнена торба', recommendedColor: BAG_COLOR },
      { role: 'bodysuit', designId: 'xmas-gift-set-5-bodysuit', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: WHITE },
      { role: 'mug', designId: 'xmas-gift-set-5-mug', productId: 'mug-classic', productType: 'mug', labelEn: 'Ceramic mug', labelMk: 'Керамичка шолја', recommendedColor: WHITE },
    ],
  },
];

export function getChristmasGiftSetPackTemplate(packId: string) {
  return christmasGiftSetPackTemplates.find((pack) => pack.id === packId);
}

export function getChristmasGiftSetPackTemplates() {
  return christmasGiftSetPackTemplates;
}
