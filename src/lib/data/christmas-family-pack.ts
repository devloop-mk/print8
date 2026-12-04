import type { ProductType } from '@/lib/data/catalog';

export type ChristmasFamilyMemberRole = 'dad' | 'mom' | 'baby';

export type ChristmasFamilyNameFieldKey = 'dadName' | 'momName' | 'babyName';

export interface ChristmasFamilyPackMember {
  role: ChristmasFamilyMemberRole;
  designId: string;
  productId: string;
  productType: ProductType;
  labelEn: string;
  labelMk: string;
  recommendedColor: string;
}

export interface ChristmasFamilyPackTemplate {
  id: string;
  nameKey: string;
  titleEn: string;
  titleMk: string;
  members: [ChristmasFamilyPackMember, ChristmasFamilyPackMember, ChristmasFamilyPackMember];
  nameFields: ChristmasFamilyNameFieldKey[];
  discountPercent: number;
  coverImage: string;
  collection: 'christmas-family-packs';
}

export const CHRISTMAS_FAMILY_PACK_DISCOUNT_PERCENT = 10;

const HOODIE_COLOR = '#6b7280';
const HOODIE_DARK = '#1C1A1D';

export const christmasFamilyPackTemplates: ChristmasFamilyPackTemplate[] = [
  {
    id: 'xmas-family-pack-santa-hat',
    coverImage: '/designs/christmas-family/pack-covers/pack-cover-santa-hat.jpg',
    nameKey: 'christmasFamilyPackSanta',
    titleEn: 'Family pack — DAD / MOM / MINI',
    titleMk: 'Семеен пакет — DAD / MOM / MINI',
    discountPercent: CHRISTMAS_FAMILY_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-family-packs',
    nameFields: ['dadName', 'momName', 'babyName'],
    members: [
      { role: 'dad', designId: 'xmas-family-santa-dad', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Dad hoodie', labelMk: 'Дуксер за татко', recommendedColor: HOODIE_COLOR },
      { role: 'mom', designId: 'xmas-family-santa-mom', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Mom hoodie', labelMk: 'Дуксер за мајка', recommendedColor: HOODIE_COLOR },
      { role: 'baby', designId: 'xmas-family-santa-baby', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: '#ffffff' },
    ],
  },
  {
    id: 'xmas-family-pack-my-first-christmas',
    coverImage: '/designs/christmas-family/pack-covers/pack-cover-my-first-christmas.jpg',
    nameKey: 'christmasFamilyPackFirstChristmas',
    titleEn: 'Family pack — My first Christmas',
    titleMk: 'Семеен пакет — My first Christmas',
    discountPercent: CHRISTMAS_FAMILY_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-family-packs',
    nameFields: [],
    members: [
      { role: 'dad', designId: 'xmas-family-first-dad', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Dad hoodie', labelMk: 'Дуксер за татко', recommendedColor: HOODIE_DARK },
      { role: 'mom', designId: 'xmas-family-first-mom', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Mom hoodie', labelMk: 'Дуксер за мајка', recommendedColor: HOODIE_DARK },
      { role: 'baby', designId: 'xmas-family-first-baby', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: '#ffffff' },
    ],
  },
  {
    id: 'xmas-family-pack-reindeer',
    coverImage: '/designs/christmas-family/pack-covers/pack-cover-reindeer.jpg',
    nameKey: 'christmasFamilyPackReindeer',
    titleEn: 'Family pack — Reindeer',
    titleMk: 'Семеен пакет — Reindeer',
    discountPercent: CHRISTMAS_FAMILY_PACK_DISCOUNT_PERCENT,
    collection: 'christmas-family-packs',
    nameFields: ['babyName'],
    members: [
      { role: 'dad', designId: 'xmas-family-reindeer-dad', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Dad hoodie', labelMk: 'Дуксер за татко', recommendedColor: HOODIE_DARK },
      { role: 'mom', designId: 'xmas-family-reindeer-mom', productId: 'hoodie-basic', productType: 'hoodie', labelEn: 'Mom hoodie', labelMk: 'Дуксер за мајка', recommendedColor: HOODIE_DARK },
      { role: 'baby', designId: 'xmas-family-reindeer-baby', productId: 'bodysuit-long-sleeve', productType: 'bodysuit', labelEn: 'Baby bodysuit', labelMk: 'Боди за бебе', recommendedColor: '#ffffff' },
    ],
  },
];

export function getChristmasFamilyPackTemplate(packId: string) {
  return christmasFamilyPackTemplates.find((pack) => pack.id === packId);
}

export function getChristmasFamilyPackTemplates() {
  return christmasFamilyPackTemplates;
}
