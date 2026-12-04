import type { Product, ProductDesignTemplate } from '@/lib/data/catalog';
import type { ChristmasGiftSetPackMember } from '@/lib/data/christmas-gift-set-pack';
import { getDesignApplicableColors } from '@/lib/products/design-applicable-colors';
import { getProductById } from '@/lib/cart/product-cart';
import { getStaticProductDesignTemplates } from '@/lib/products/merged-product-designs';
import type { ChristmasGiftSetCartMemberState } from '@/lib/products/christmas-gift-set-cart-state';

export function christmasGiftSetMemberOffersChoices(
  member: ChristmasGiftSetPackMember,
  product: Product,
  design: ProductDesignTemplate,
): boolean {
  const hasColorChoice = getDesignApplicableColors(design, product).length > 1;
  const hasSizeChoice =
    member.role === 'bodysuit' &&
    Boolean(product.sizes && product.sizes.length > 1);
  return hasColorChoice || hasSizeChoice;
}

export function christmasGiftSetCartMemberOffersChoices(
  member: ChristmasGiftSetCartMemberState,
): boolean {
  const product = getProductById(member.productId);
  const design = getStaticProductDesignTemplates().find(
    (template) => template.id === member.designId,
  );
  if (!product || !design) {
    return member.role === 'bodysuit';
  }
  return christmasGiftSetMemberOffersChoices(
    {
      role: member.role,
      designId: member.designId,
      productId: member.productId,
      productType: product.type,
      labelEn: member.labelEn,
      labelMk: member.labelMk,
      recommendedColor: member.color,
    },
    product,
    design,
  );
}