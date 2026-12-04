import type { ChristmasGiftSetMemberRole } from '@/lib/data/christmas-gift-set-pack';
import {
  getChristmasGiftSetPackTemplate,
  type ChristmasGiftSetPackTemplate,
} from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { getProductById } from '@/lib/cart/product-cart';
import { getStaticProductDesignTemplates } from '@/lib/products/merged-product-designs';
import { getChristmasGiftSetPackPrice } from '@/lib/products/christmas-gift-set-pack-order';

export const CHRISTMAS_GIFT_SET_CART_STATE_VERSION = 1;

export type ChristmasGiftSetCartMemberState = {
  role: ChristmasGiftSetMemberRole;
  productId: string;
  designId: string;
  color: string;
  size: string;
  labelEn: string;
  labelMk: string;
  previewDataUrl?: string;
};

export type ChristmasGiftSetCartState = {
  version: typeof CHRISTMAS_GIFT_SET_CART_STATE_VERSION;
  packId: string;
  titleEn: string;
  titleMk: string;
  coverImage: string;
  discountPercent: number;
  members: [
    ChristmasGiftSetCartMemberState,
    ChristmasGiftSetCartMemberState,
    ChristmasGiftSetCartMemberState,
  ];
};

export function serializeChristmasGiftSetCartState(
  state: ChristmasGiftSetCartState,
): string {
  return JSON.stringify(state);
}

export function parseChristmasGiftSetCartState(
  raw: string | undefined,
): ChristmasGiftSetCartState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ChristmasGiftSetCartState;
    if (parsed.version !== CHRISTMAS_GIFT_SET_CART_STATE_VERSION) return null;
    if (!parsed.packId || !Array.isArray(parsed.members)) return null;
    if (parsed.members.length !== 3) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isChristmasGiftSetCartItem(item: {
  metadata?: Record<string, string | number | boolean>;
}): boolean {
  return Boolean(item.metadata?.isChristmasGiftSetPack);
}

function designsForState(
  state: ChristmasGiftSetCartState,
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

export function getChristmasGiftSetCartPackTemplate(
  state: ChristmasGiftSetCartState,
): ChristmasGiftSetPackTemplate | undefined {
  return getChristmasGiftSetPackTemplate(state.packId);
}

export function calculateChristmasGiftSetCartTotal(
  state: ChristmasGiftSetCartState,
): number | null {
  const pack = getChristmasGiftSetCartPackTemplate(state);
  const designs = designsForState(state);
  if (!pack || !designs) return null;
  return getChristmasGiftSetPackPrice(pack, designs);
}

export function getChristmasGiftSetCartBodysuitMember(
  state: ChristmasGiftSetCartState,
): ChristmasGiftSetCartMemberState | undefined {
  return state.members.find((member) => member.role === 'bodysuit');
}

export function withChristmasGiftSetBodysuitSize(
  state: ChristmasGiftSetCartState,
  size: string,
): ChristmasGiftSetCartState {
  return {
    ...state,
    members: state.members.map((member) =>
      member.role === 'bodysuit' ? { ...member, size } : member,
    ) as ChristmasGiftSetCartState['members'],
  };
}

export function getChristmasGiftSetCartMemberProductSizes(
  state: ChristmasGiftSetCartState,
  role: ChristmasGiftSetMemberRole,
): string[] {
  const member = state.members.find((item) => item.role === role);
  if (!member) return [];
  const product = getProductById(member.productId);
  return product?.sizes ?? [];
}