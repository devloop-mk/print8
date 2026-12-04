import { products, type Product, type ProductDesignTemplate } from '@/lib/data/catalog';
import type {
  ChristmasGiftSetPackMember,
  ChristmasGiftSetPackTemplate,
} from '@/lib/data/christmas-gift-set-pack';
import type { CartItem } from '@/lib/cart/types';
import {
  buildPremadeDesignCartPayload,
  getPremadeDesignUnitPrice,
} from '@/lib/products/premade-design-order';
import { roundChristmasFamilyPackTotalMKD } from '@/lib/products/christmas-family-pack-order';

function memberProduct(member: ChristmasGiftSetPackMember): Product {
  const product = products.find((item) => item.id === member.productId);
  if (!product) {
    throw new Error(`Unknown product id ${member.productId}`);
  }
  return product;
}

function discountedUnitPrice(listUnit: number, discountPercent: number): number {
  return Math.round(listUnit * (1 - discountPercent / 100));
}

function computePackTotal(listTotal: number, discountPercent: number): number {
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

export function getChristmasGiftSetPackListPrice(
  pack: ChristmasGiftSetPackTemplate,
  designs: ProductDesignTemplate[],
): number {
  return pack.members.reduce((sum, member, index) => {
    const product = memberProduct(member);
    const design = designs[index];
    return sum + getPremadeDesignUnitPrice(product, design);
  }, 0);
}

export function getChristmasGiftSetPackPrice(
  pack: ChristmasGiftSetPackTemplate,
  designs: ProductDesignTemplate[],
): number {
  const list = getChristmasGiftSetPackListPrice(pack, designs);
  return computePackTotal(list, pack.discountPercent);
}

export function buildChristmasGiftSetPackCartItems({
  pack,
  designs,
  memberColors,
  memberSizes,
  packTitle,
  capturedPreviews,
}: {
  pack: ChristmasGiftSetPackTemplate;
  designs: ProductDesignTemplate[];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  packTitle: string;
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): Omit<CartItem, 'id'>[] {
  const listPrices = pack.members.map((member, index) => {
    const product = memberProduct(member);
    return getPremadeDesignUnitPrice(product, designs[index]);
  });
  const listTotal = listPrices.reduce((sum, value) => sum + value, 0);
  const packPrice = computePackTotal(listTotal, pack.discountPercent);
  const unitPrices = allocatePackUnitPrices(listPrices, packPrice);

  return pack.members.map((member, index) => {
    const product = memberProduct(member);
    const design = designs[index];
    const listUnit = listPrices[index];
    const unitPrice = unitPrices[index];
    const label = member.labelEn;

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
        giftSetPackId: pack.id,
        giftSetPackRole: member.role,
        giftSetPackListUnitPrice: listUnit,
        giftSetPackDiscountPercent: pack.discountPercent,
      },
    };
  });
}