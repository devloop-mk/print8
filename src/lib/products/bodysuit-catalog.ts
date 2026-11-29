import { getProductById } from '@/lib/cart/product-cart';
import {
  isBrowsableProduct,
  products,
  type Product,
  type ProductDesignTemplate,
} from '@/lib/data/catalog';

export const BODYSUIT_SHORT_SLEEVE_ID = 'bodysuit-basic';
export const BODYSUIT_LONG_SLEEVE_ID = 'bodysuit-long-sleeve';

export function isBodysuitProduct(product: Product): boolean {
  return product.type === 'bodysuit';
}

/** Single price per sleeve style — print size does not change the total. */
export function getBodysuitUnitPrice(product: Product): number {
  return product.basePrice;
}

export function getDesignBodysuitProductOptions(
  design: ProductDesignTemplate,
): Product[] {
  const fromIds = (design.productIds ?? [])
    .map((id) => getProductById(id))
    .filter(
      (product): product is Product =>
        Boolean(product && product.type === 'bodysuit'),
    );
  if (fromIds.length > 0) return fromIds;

  return products.filter(
    (product) => product.type === 'bodysuit' && isBrowsableProduct(product),
  );
}