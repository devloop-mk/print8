import type { CartItem } from '@/lib/cart/types';
import type {
  ChristmasGiftSetPackTemplate,
  ChristmasGiftSetPackMember,
} from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { buildChristmasGiftSetPackDetailUrl } from '@/lib/products/paths';
import { getChristmasGiftSetPackPrice } from '@/lib/products/christmas-gift-set-pack-order';
import {
  calculateChristmasGiftSetCartTotal,
  isChristmasGiftSetCartItem,
  parseChristmasGiftSetCartState,
  serializeChristmasGiftSetCartState,
  type ChristmasGiftSetCartState,
} from '@/lib/products/christmas-gift-set-cart-state';
import { christmasGiftSetCartMemberOffersChoices } from '@/lib/products/christmas-gift-set-choices';

export function buildChristmasGiftSetCartState({
  pack,
  designs,
  memberColors,
  memberSizes,
  capturedPreviews,
}: {
  pack: ChristmasGiftSetPackTemplate;
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): ChristmasGiftSetCartState {
  return {
    version: 1,
    packId: pack.id,
    titleEn: pack.titleEn,
    titleMk: pack.titleMk,
    coverImage: pack.coverImage,
    discountPercent: pack.discountPercent,
    members: pack.members.map((member, index) => {
      const previewDataUrl = capturedPreviews?.[index];
      const storePreview =
        previewDataUrl &&
        previewDataUrl.startsWith('data:') &&
        previewDataUrl.length > 100;
      return memberToCartMember(
        member,
        memberColors[index],
        memberSizes[index],
        storePreview ? previewDataUrl : undefined,
      );
    }) as ChristmasGiftSetCartState['members'],
  };
}

function memberToCartMember(
  member: ChristmasGiftSetPackMember,
  color: string,
  size: string,
  previewDataUrl?: string,
): ChristmasGiftSetCartState['members'][number] {
  return {
    role: member.role,
    productId: member.productId,
    designId: member.designId,
    color,
    size,
    labelEn: member.labelEn,
    labelMk: member.labelMk,
    ...(previewDataUrl ? { previewDataUrl } : {}),
  };
}

export function buildChristmasGiftSetPackCartPayload({
  pack,
  designs,
  memberColors,
  memberSizes,
  packTitle,
  capturedPreviews,
}: {
  pack: ChristmasGiftSetPackTemplate;
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  packTitle: string;
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): Omit<CartItem, 'id'> {
  const state = buildChristmasGiftSetCartState({
    pack,
    designs,
    memberColors,
    memberSizes,
    capturedPreviews,
  });
  const total =
    calculateChristmasGiftSetCartTotal(state) ??
    getChristmasGiftSetPackPrice(pack, designs);
  const bodysuitPreview = state.members.find((m) => m.role === 'bodysuit')
    ?.previewDataUrl;

  return {
    type: 'product',
    name: packTitle,
    price: total,
    quantity: 1,
    metadata: {
      isChristmasGiftSetPack: true,
      isCustomized: true,
      giftSetPackId: pack.id,
      giftSetPackData: serializeChristmasGiftSetCartState(state),
      giftSetPackDiscountPercent: pack.discountPercent,
    },
    designPreview: bodysuitPreview ?? pack.coverImage,
  };
}

export function getChristmasGiftSetStateFromCartItem(
  item: CartItem,
): ChristmasGiftSetCartState | null {
  if (!isChristmasGiftSetCartItem(item)) return null;
  const raw = item.metadata?.giftSetPackData;
  if (typeof raw !== 'string') return null;
  return parseChristmasGiftSetCartState(raw);
}

export function buildChristmasGiftSetPackEditUrl(packId: string): string {
  return buildChristmasGiftSetPackDetailUrl(packId);
}

function isUsablePreviewSrc(src: string | undefined): src is string {
  if (!src) return false;
  if (src.startsWith('/')) return true;
  if (src.startsWith('data:image/') && src.length > 100) return true;
  return src.startsWith('http');
}

export function getChristmasGiftSetCartPreviewImages(
  item: CartItem,
  locale: string,
): Array<{ src: string; label?: string }> {
  const state = getChristmasGiftSetStateFromCartItem(item);
  if (!state) {
    if (isUsablePreviewSrc(item.designPreview)) {
      return [{ src: item.designPreview, label: item.name }];
    }
    return [];
  }

  for (const member of state.members) {
    if (!christmasGiftSetCartMemberOffersChoices(member)) continue;
    const label = locale === 'mk' ? member.labelMk : member.labelEn;
    if (isUsablePreviewSrc(member.previewDataUrl)) {
      return [{ src: member.previewDataUrl, label }];
    }
    if (isUsablePreviewSrc(item.designPreview)) {
      return [{ src: item.designPreview, label }];
    }
    break;
  }

  const packTitle = locale === 'mk' ? state.titleMk : state.titleEn;
  if (isUsablePreviewSrc(state.coverImage)) {
    return [{ src: state.coverImage, label: packTitle }];
  }
  return [];
}

export function buildChristmasGiftSetCartItemUpdateForBodysuitSize(
  item: CartItem,
  size: string,
): Partial<CartItem> | null {
  const state = getChristmasGiftSetStateFromCartItem(item);
  if (!state) return null;
  const nextState = {
    ...state,
    members: state.members.map((member) =>
      member.role === 'bodysuit' ? { ...member, size } : member,
    ) as ChristmasGiftSetCartState['members'],
  };
  const price = calculateChristmasGiftSetCartTotal(nextState);
  return {
    ...(price !== null ? { price } : {}),
    metadata: {
      ...item.metadata,
      giftSetPackData: serializeChristmasGiftSetCartState(nextState),
    },
  };
}

export { isChristmasGiftSetCartItem };