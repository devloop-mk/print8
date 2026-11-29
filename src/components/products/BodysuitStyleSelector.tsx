'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Product } from '@/lib/data/catalog';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function BodysuitStyleSelector({
  options,
  valueId,
  onChange,
  className,
}: {
  options: Product[];
  valueId: string;
  onChange: (productId: string) => void;
  className?: string;
}) {
  const t = useTranslations('products.bodysuitStyle');
  const ti = useTranslations('products.items');
  const locale = useLocale();

  if (options.length <= 1) return null;

  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-medium text-ink-700">
        {t('label')}
      </label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium transition',
              valueId === option.id
                ? 'bg-brand-600 text-white'
                : 'bg-ink-100 text-ink-600 hover:bg-ink-200',
            )}
          >
            {ti(option.nameKey ?? 'bodysuitBasic')} ·{' '}
            {formatPrice(option.basePrice, locale)}
          </button>
        ))}
      </div>
    </div>
  );
}