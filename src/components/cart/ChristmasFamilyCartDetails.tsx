'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { CartItem } from '@/lib/cart/types';
import type { ChristmasFamilyMemberRole } from '@/lib/data/christmas-family-pack';
import { getColorSwatchDisplayHex } from '@/lib/products/product-color-labels';
import { getChristmasFamilyStateFromCartItem } from '@/lib/products/christmas-family-cart';
import { getChristmasFamilyCartMemberProductSizes } from '@/lib/products/christmas-family-cart-state';

export function ChristmasFamilyCartDetails({
  item,
  onMemberSizeChange,
}: {
  item: CartItem;
  onMemberSizeChange: (
    role: ChristmasFamilyMemberRole,
    size: string,
  ) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('cart.christmasFamily');
  const state = getChristmasFamilyStateFromCartItem(item);
  if (!state) return null;

  const nameRows: Array<{ label: string; value: string }> = [];
  if (state.names.dadName) {
    nameRows.push({ label: t('nameDad'), value: state.names.dadName });
  }
  if (state.names.momName) {
    nameRows.push({ label: t('nameMom'), value: state.names.momName });
  }
  if (state.names.babyName) {
    nameRows.push({ label: t('nameBaby'), value: state.names.babyName });
  }

  return (
    <div className="mt-2 space-y-2 text-sm text-ink-600">
      {nameRows.length > 0 ? (
        <ul className="space-y-0.5">
          {nameRows.map((row) => (
            <li key={row.label}>
              <span className="text-ink-500">{row.label}:</span>{' '}
              <span className="font-medium text-ink-800">{row.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="space-y-1.5">
        {state.members.map((member) => {
          const label = locale === 'mk' ? member.labelMk : member.labelEn;
          const sizes = getChristmasFamilyCartMemberProductSizes(
            state,
            member.role,
          );
          const showSizeSelect = sizes.length > 1 && member.size;
          return (
            <li
              key={member.role}
              className="flex flex-wrap items-center gap-x-2 gap-y-1"
            >
              <span className="text-ink-700">{label}</span>
              <span className="inline-flex items-center gap-1 text-ink-500">
                {t('color')}
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border border-ink-200"
                  style={{
                    backgroundColor: getColorSwatchDisplayHex(member.color),
                  }}
                  title={member.color}
                />
              </span>
              {showSizeSelect ? (
                <label className="inline-flex items-center gap-1.5 text-ink-500">
                  {t('size')}
                  <select
                    value={member.size}
                    onChange={(e) =>
                      onMemberSizeChange(member.role, e.target.value)
                    }
                    className="rounded-lg border border-ink-300 bg-white px-2 py-0.5 text-sm text-ink-700"
                    aria-label={t('changeSize', { product: label })}
                  >
                    {sizes.map((s) => (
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
    </div>
  );
}