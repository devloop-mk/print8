'use client';

import { useTranslations } from 'next-intl';
import { RotateCcw, X } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
export function CartRemovalUndoToast() {
  const t = useTranslations('cart');
  const { removalUndo, undoCartRemoval, dismissCartRemovalUndo } = useCart();

  if (!removalUndo) return null;

  const displayName =
    removalUndo.productName.length > 56
      ? `${removalUndo.productName.slice(0, 53).trimEnd()}…`
      : removalUndo.productName;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-[75] flex justify-center px-3 sm:bottom-6"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border border-ink-200 bg-ink-900 px-4 py-3 text-sm text-white shadow-lg">
        <p className="min-w-0 flex-1 leading-snug">
          {t('removedFromCart', { name: displayName })}
        </p>
        <button
          type="button"
          onClick={undoCartRemoval}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          {t('undoRemove')}
        </button>
        <button
          type="button"
          onClick={dismissCartRemovalUndo}
          className="shrink-0 text-white/60 transition hover:text-white"
          aria-label={t('dismissRemovalUndo')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}