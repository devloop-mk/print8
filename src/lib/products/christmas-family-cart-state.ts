import type {
  ChristmasFamilyMemberRole,
  ChristmasFamilyNameFieldKey,
} from '@/lib/data/christmas-family-pack';
import {
  getChristmasFamilyPackTemplate,
  type ChristmasFamilyPackTemplate,
} from '@/lib/data/christmas-family-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { getProductById } from '@/lib/cart/product-cart';
import { getStaticProductDesignTemplates } from '@/lib/products/merged-product-designs';
import { getChristmasFamilyPackPrice } from '@/lib/products/christmas-family-pack-order';

export const CHRISTMAS_FAMILY_CART_STATE_VERSION = 1;

export type ChristmasFamilyCartMemberState = {
  role: ChristmasFamilyMemberRole;
  productId: string;
  designId: string;
  color: string;
  recommendedColor: string;
  size: string;
  labelEn: string;
  labelMk: string;
  previewDataUrl?: string;
};

export type ChristmasFamilyCartState = {
  version: typeof CHRISTMAS_FAMILY_CART_STATE_VERSION;
  packId: string;
  titleEn: string;
  titleMk: string;
  coverImage: string;
  discountPercent: number;
  names: Partial<Record<ChristmasFamilyNameFieldKey, string>>;
  members: [
    ChristmasFamilyCartMemberState,
    ChristmasFamilyCartMemberState,
    ChristmasFamilyCartMemberState,
  ];
};

export function serializeChristmasFamilyCartState(
  state: ChristmasFamilyCartState,
): string {
  return JSON.stringify(state);
}

export function parseChristmasFamilyCartState(
  raw: string | undefined,
): ChristmasFamilyCartState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ChristmasFamilyCartState;
    if (parsed.version !== CHRISTMAS_FAMILY_CART_STATE_VERSION) return null;
    if (!parsed.packId || !Array.isArray(parsed.members)) return null;
    if (parsed.members.length !== 3) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isChristmasFamilyPackCartItem(item: {
  metadata?: Record<string, string | number | boolean>;
}): boolean {
  return Boolean(item.metadata?.isChristmasFamilyPack);
}

function designsForState(
  state: ChristmasFamilyCartState,
): [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate] | null {
  const templates = getStaticProductDesignTemplates();
  const designs = state.members.map((member) =>
    templates.find((template) => template.id === member.designId),
  );
  if (designs.some((design) => !design)) return null;
  return designs as [
    ProductDesignTemplate,
    ProductDesignTemplate,
    ProductDesignTemplate,
  ];
}

export function normalizeFamilyPackColorKey(color: string): string {
  return color.trim().toLowerCase();
}

export function familyPackMemberColorChanged(
  member: ChristmasFamilyCartMemberState,
): boolean {
  return (
    normalizeFamilyPackColorKey(member.color) !==
    normalizeFamilyPackColorKey(member.recommendedColor)
  );
}

export function getChristmasFamilyCartPackTemplate(
  state: ChristmasFamilyCartState,
): ChristmasFamilyPackTemplate | undefined {
  return getChristmasFamilyPackTemplate(state.packId);
}

export function calculateChristmasFamilyCartTotal(
  state: ChristmasFamilyCartState,
): number | null {
  const pack = getChristmasFamilyCartPackTemplate(state);
  const designs = designsForState(state);
  if (!pack || !designs) return null;
  const sizes = state.members.map((m) => m.size) as [
    string,
    string,
    string,
  ];
  return getChristmasFamilyPackPrice(pack, designs, sizes);
}

export function getChristmasFamilyCartMemberProductSizes(
  state: ChristmasFamilyCartState,
  role: ChristmasFamilyMemberRole,
): string[] {
  const member = state.members.find((item) => item.role === role);
  if (!member) return [];
  const product = getProductById(member.productId);
  return product?.sizes ?? [];
}