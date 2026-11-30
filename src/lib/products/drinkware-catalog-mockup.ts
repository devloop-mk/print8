import type { Product, ProductSide } from '@/lib/data/catalog';
import { getProductMockup } from '@/lib/data/catalog';
import { getProductById } from '@/lib/cart/product-cart';
import { isInnerColorMug } from '@/lib/products/drinkware-sublimation-patch';
import type { MockupDisplayVariant } from '@/lib/products/product-mockup-layout';

const CLASSIC_MUG_EXTERIOR_MOCKUP = '/mugs/mug-white-classic-v2.jpg';

/**
 * Koni inner-color supplier photos are top/interior views — finished designs
 * print on the outer wall (same as mug-classic). Use the classic exterior on
 * catalog cards and design grids only; customizer keeps the real product asset.
 */
export function shouldUseClassicExteriorDesignMockup(
  productId: string | undefined,
  variant: MockupDisplayVariant,
): boolean {
  if (variant === 'customizer') return false;
  return isInnerColorMug(productId);
}

export function getProductDesignOverlayMockup(
  product: Product,
  color: string,
  side: ProductSide,
  variant: MockupDisplayVariant,
): string {
  if (shouldUseClassicExteriorDesignMockup(product.id, variant)) {
    const classic = getProductById('mug-classic');
    if (classic) {
      return getProductMockup(classic, '#ffffff', side);
    }
    return CLASSIC_MUG_EXTERIOR_MOCKUP;
  }
  return getProductMockup(product, color, side);
}