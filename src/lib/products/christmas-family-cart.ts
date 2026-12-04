import type { CartItem } from '@/lib/cart/types';
import type {
  ChristmasFamilyMemberRole,
  ChristmasFamilyPackTemplate,
  ChristmasFamilyPackMember,
  ChristmasFamilyNameFieldKey,
} from '@/lib/data/christmas-family-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { buildChristmasFamilyPackDetailUrl } from '@/lib/products/paths';
import type { ChristmasFamilyPackNames } from '@/lib/products/christmas-family-pack-order';
import { getChristmasFamilyPackPrice } from '@/lib/products/christmas-family-pack-order';
import {
  calculateChristmasFamilyCartTotal,
  familyPackMemberColorChanged,
  isChristmasFamilyPackCartItem,
  parseChristmasFamilyCartState,
  serializeChristmasFamilyCartState,
  type ChristmasFamilyCartState,
  type ChristmasFamilyCartMemberState,
} from '@/lib/products/christmas-family-cart-state';

function isUsablePreviewDataUrl(value: string | undefined): value is string {
  return Boolean(
    value && value.startsWith('data:image/') && value.length > 100,
  );
}

function trimmedNames(
  names: ChristmasFamilyPackNames,
): Partial<Record<ChristmasFamilyNameFieldKey, string>> {
  const out: Partial<Record<ChristmasFamilyNameFieldKey, string>> = {};
  if (names.dadName?.trim()) out.dadName = names.dadName.trim();
  if (names.momName?.trim()) out.momName = names.momName.trim();
  if (names.babyName?.trim()) out.babyName = names.babyName.trim();
  return out;
}

export function buildChristmasFamilyCartState({
  pack,
  designs,
  memberColors,
  memberSizes,
  names,
  capturedPreviews,
}: {
  pack: ChristmasFamilyPackTemplate;
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  names: ChristmasFamilyPackNames;
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): ChristmasFamilyCartState {
  return {
    version: 1,
    packId: pack.id,
    titleEn: pack.titleEn,
    titleMk: pack.titleMk,
    coverImage: pack.coverImage,
    discountPercent: pack.discountPercent,
    names: trimmedNames(names),
    members: pack.members.map((member, index) =>
      memberToCartMember(
        member,
        memberColors[index],
        memberSizes[index],
        capturedPreviews?.[index],
      ),
    ) as ChristmasFamilyCartState['members'],
  };
}

function memberToCartMember(
  member: ChristmasFamilyPackMember,
  color: string,
  size: string,
  previewDataUrl?: string,
): ChristmasFamilyCartMemberState {
  const storePreview =
    isUsablePreviewDataUrl(previewDataUrl) &&
    color.trim().toLowerCase() !== member.recommendedColor.trim().toLowerCase();

  return {
    role: member.role,
    productId: member.productId,
    designId: member.designId,
    color,
    recommendedColor: member.recommendedColor,
    size,
    labelEn: member.labelEn,
    labelMk: member.labelMk,
    ...(storePreview ? { previewDataUrl } : {}),
  };
}

export function buildChristmasFamilyPackCartPayload({
  pack,
  designs,
  memberColors,
  memberSizes,
  names,
  packTitle,
  capturedPreviews,
}: {
  pack: ChristmasFamilyPackTemplate;
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
  memberColors: [string, string, string];
  memberSizes: [string, string, string];
  names: ChristmasFamilyPackNames;
  packTitle: string;
  capturedPreviews?: [string | undefined, string | undefined, string | undefined];
}): Omit<CartItem, 'id'> {
  const state = buildChristmasFamilyCartState({
    pack,
    designs,
    memberColors,
    memberSizes,
    names,
    capturedPreviews,
  });
  const total =
    calculateChristmasFamilyCartTotal(state) ??
    getChristmasFamilyPackPrice(pack, designs, memberSizes);

  return {
    type: 'product',
    name: packTitle,
    price: total,
    quantity: 1,
    metadata: {
      isChristmasFamilyPack: true,
      isCustomized: true,
      familyPackId: pack.id,
      familyPackData: serializeChristmasFamilyCartState(state),
      familyPackDiscountPercent: pack.discountPercent,
    },
    designPreview: pack.coverImage,
  };
}

export function getChristmasFamilyStateFromCartItem(
  item: CartItem,
): ChristmasFamilyCartState | null {
  if (!isChristmasFamilyPackCartItem(item)) return null;
  const raw = item.metadata?.familyPackData;
  if (typeof raw !== 'string') return null;
  return parseChristmasFamilyCartState(raw);
}

export function buildChristmasFamilyPackEditUrl(
  packId: string,
  cartItemId: string,
): string {
  const base = buildChristmasFamilyPackDetailUrl(packId);
  return `${base}?edit=${encodeURIComponent(cartItemId)}`;
}

export function christmasFamilyCartStateToForm(state: ChristmasFamilyCartState): {
  colors: [string, string, string];
  sizes: [string, string, string];
  names: Record<'dadName' | 'momName' | 'babyName', string>;
} {
  return {
    colors: state.members.map((member) => member.color) as [
      string,
      string,
      string,
    ],
    sizes: state.members.map((member) => member.size) as [
      string,
      string,
      string,
    ],
    names: {
      dadName: state.names.dadName ?? '',
      momName: state.names.momName ?? '',
      babyName: state.names.babyName ?? '',
    },
  };
}

function isUsablePreviewSrc(src: string | undefined): src is string {
  if (!src) return false;
  if (src.startsWith('/')) return true;
  if (src.startsWith('data:image/') && src.length > 100) return true;
  return src.startsWith('http');
}

export function getChristmasFamilyCartPreviewImages(
  item: CartItem,
  locale: string,
): Array<{ src: string; label?: string }> {
  const state = getChristmasFamilyStateFromCartItem(item);
  if (!state) {
    if (isUsablePreviewSrc(item.designPreview)) {
      return [{ src: item.designPreview, label: item.name }];
    }
    return [];
  }

  const packTitle = locale === 'mk' ? state.titleMk : state.titleEn;
  const images: Array<{ src: string; label?: string }> = [];

  if (isUsablePreviewSrc(state.coverImage)) {
    images.push({ src: state.coverImage, label: packTitle });
  }

  for (const member of state.members) {
    if (!familyPackMemberColorChanged(member)) continue;
    if (!isUsablePreviewSrc(member.previewDataUrl)) continue;
    const label = locale === 'mk' ? member.labelMk : member.labelEn;
    images.push({ src: member.previewDataUrl, label });
  }

  return images;
}

export function buildChristmasFamilyCartItemUpdateForMemberSize(
  item: CartItem,
  role: ChristmasFamilyMemberRole,
  size: string,
): Partial<CartItem> | null {
  const state = getChristmasFamilyStateFromCartItem(item);
  if (!state) return null;
  const nextState: ChristmasFamilyCartState = {
    ...state,
    members: state.members.map((member) =>
      member.role === role ? { ...member, size } : member,
    ) as ChristmasFamilyCartState['members'],
  };
  const price = calculateChristmasFamilyCartTotal(nextState);
  return {
    ...(price !== null ? { price } : {}),
    metadata: {
      ...item.metadata,
      familyPackData: serializeChristmasFamilyCartState(nextState),
    },
  };
}

export { isChristmasFamilyPackCartItem };