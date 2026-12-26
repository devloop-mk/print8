import {
  clampCatalogPage,
  getCatalogPageCount,
  parseCatalogPage,
} from '@/lib/catalog/pagination';

export const INTERNAL_ORDERS_PAGE_SIZE = 30;

export function parseInternalOrderPage(value: string | null | undefined): number {
  return parseCatalogPage(value);
}

export function getInternalOrderPageCount(
  totalItems: number,
  pageSize = INTERNAL_ORDERS_PAGE_SIZE,
): number {
  return getCatalogPageCount(totalItems, pageSize);
}

export function clampInternalOrderPage(
  page: number,
  totalItems: number,
  pageSize = INTERNAL_ORDERS_PAGE_SIZE,
): number {
  return clampCatalogPage(page, totalItems, pageSize);
}