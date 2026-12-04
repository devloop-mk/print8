import { products, type Product, type ProductDesignTemplate } from '@/lib/data/catalog';
import type {
  ChristmasFamilyPackMember,
  ChristmasFamilyPackTemplate,
  ChristmasFamilyNameFieldKey,
} from '@/lib/data/christmas-family-pack';
import type { CartItem } from '@/lib/cart/types';
import {
  buildPremadeDesignCartPayload,
  getPremadeDesignUnitPrice,
} from '@/lib/products/premade-design-order';

export type ChristmasFamilyPackNames = Partial<
  Record<ChristmasFamilyNameFieldKey, string>
>;

function memberProduct(member: ChristmasFamilyPackMember): Product {
  const product = products.find((item) => item.id === member.productId);
  if (!product) {
    throw new Error(`Unknown product id ${member.productId}`);
  }
  return product;
}

function discountedUnitPrice(listUnit: number, discountPercent: number): number {
  return Math.round(listUnit * (1 - discountPercent / 100));
}

/** Pack totals shown to customers (e.g. 2682 → 2680 MKD). */
export function roundChristmasFamilyPackTotalMKD(amount: number): number {
  return Math.floor(amount / 10) * 10;
}

function computeChristmasFamilyPackTotal(
  listTotal: number,
  discountPercent: number,
): number {
  return roundChristmasFamilyPackTotalMKD(
    discountedUnitPrice(listTotal, discountPercent),
  );
}

function allocatePackUnitPrices(
  listPrices: number[],
  packTotal: number,
): number[] {
  const listTotal = listPrices.reduce((sum, value) => sum + value, 0);
  if (listTotal <= 0) return listPrices.map(() => 0);

  const unitPrices: number[] = [];
  let allocated = 0;
  for (let index = 0; index < listPrices.length; index++) {
    const isLast = index === listPrices.length - 1;
    const share = isLast
      ? packTotal - allocated
      : Math.round((packTotal * listPrices[index]) / listTotal);
    unitPrices.push(share);
    allocated += share;
  }
  return unitPrices;
}

export function getChristmasFamilyPackListPrice(
  pack: ChristmasFamilyPackTemplate,
  designs: ProductDesignTemplate[],
  memberSizes?: [string, string, string],
): number {
  return pack.members.reduce((sum, member, index) => {
    const product = memberProduct(member);
    const design = designs[index];
    const size = memberSizes?.[index];
    return sum + getPremadeDesignUnitPrice(product, design, size);
  }, 0);
}

export function getChristmasFamilyPackPrice(
  pack: ChristmasFamilyPackTemplate,
  designs: ProductDesignTemplate[],
  memberSizes?: [string, string, string],
): number {
  const list = getChristmasFamilyPackListPrice(pack, designs, memberSizes);
  return computeChristmasFamilyPackTotal(list, pack.discountPercent);
}

export function buildChristmasFamilyPackCartItems({
  pack,
  designs,
  memberColors,
  memberSizes,
  names,
  packTitle,
  capturedPreviews,
}: {
  pack: ChristmasFamilyPackTemplate;
  designs: ProductDesignTemplate[];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  names: ChristmasFamilyPackNames;
  packTitle: string;
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): Omit<CartItem, 'id'>[] {
  const listPrices = pack.members.map((member, index) => {
    const product = memberProduct(member);
    return getPremadeDesignUnitPrice(product, designs[index]);
  });
  const listTotal = listPrices.reduce((sum, value) => sum + value, 0);
  const packPrice = computeChristmasFamilyPackTotal(
    listTotal,
    pack.discountPercent,
  );
  const unitPrices = allocatePackUnitPrices(listPrices, packPrice);

  return pack.members.map((member, index) => {
    const product = memberProduct(member);
    const design = designs[index];
    const listUnit = listPrices[index];
    const unitPrice = unitPrices[index];

    const label = member.labelEn;
    const metadataNames: Record<string, string> = {};
    if (names.dadName?.trim()) metadataNames.familyPackNameDad = names.dadName.trim();
    if (names.momName?.trim()) metadataNames.familyPackNameMom = names.momName.trim();
    if (names.babyName?.trim()) metadataNames.familyPackNameBaby = names.babyName.trim();

    const item = buildPremadeDesignCartPayload({
      product,
      design,
      color: memberColors[index],
      size: memberSizes[index],
      name: `${packTitle} — ${label}`,
      capturedPreview: capturedPreviews?.[index],
      unitPriceOverride: unitPrice,
    });

    return {
      ...item,
      metadata: {
        ...item.metadata,
        familyPackId: pack.id,
        familyPackRole: member.role,
        familyPackListUnitPrice: listUnit,
        familyPackDiscountPercent: pack.discountPercent,
        ...metadataNames,
      },
    };
  });
}