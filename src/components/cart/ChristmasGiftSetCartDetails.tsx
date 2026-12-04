'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { CartItem } from '@/lib/cart/types';
import { getColorSwatchDisplayHex } from '@/lib/products/product-color-labels';
import { getChristmasGiftSetStateFromCartItem } from '@/lib/products/christmas-gift-set-cart';
import { getChristmasGiftSetCartMemberProductSizes } from '@/lib/products/christmas-gift-set-cart-state';

export function ChristmasGiftSetCartDetails({
  item,
  onBodysuitSizeChange,
}: {
  item: CartItem;
  onBodysuitSizeChange: (size: string) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('cart.christmasGiftSet');
  const state = getChristmasGiftSetStateFromCartItem(item);
  if (!state) return null;

  const bodysuitSizes = getChristmasGiftSetCartMemberProductSizes(
    state,
    'bodysuit',
  );
  const bodysuit = state.members.find((member) => member.role === 'bodysuit');

  return (
    <ul className="mt-2 space-y-1 text-sm text-ink-600">
      {state.members.map((member) => {
        const label = locale === 'mk' ? member.labelMk : member.labelEn;
        const showSize =
          member.role === 'bodysuit' &&
          bodysuitSizes.length > 1 &&
          member.size;
        return (
          <li key={member.role} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-ink-700">{label}</span>
            <span className="inline-flex items-center gap-1 text-ink-500">
              {t('color')}
              <span
                className="inline-block h-3.5 w-3.5 rounded-full border border-ink-200"
                style={{ backgroundColor: getColorSwatchDisplayHex(member.color) }}
                title={member.color}
              />
            </span>
            {showSize && member.role === 'bodysuit' ? (
              <label className="inline-flex items-center gap-1.5 text-ink-500">
                {t('size')}
                <select
                  value={bodysuit?.size ?? member.size}
                  onChange={(e) => onBodysuitSizeChange(e.target.value)}
                  className="rounded-lg border border-ink-300 bg-white px-2 py-0.5 text-sm text-ink-700"
                  aria-label={t('changeBodysuitSize')}
                >
                  {bodysuitSizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            ) : member.size ? (
              <span className="text-ink-500">
                {t('size')}: {member.size}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}