'use client';

import { useCallback, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { BLACK_FRIDAY_COUPON_CODE } from '@/lib/coupons/store-percent-coupon';
import { cn } from '@/lib/utils';

export function BlackFridayCopyCode({
  label,
  copiedLabel,
  className,
}: {
  label: string;
  copiedLabel: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(BLACK_FRIDAY_COUPON_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }, []);

  return (
    <button
      type="button"
      onClick={() => void onCopy()}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl border-2 border-[#ff8c2a]/60 bg-black/40 px-4 py-2.5 font-mono text-lg font-bold tracking-[0.2em] text-[#ffc14d] transition hover:border-[#ff8c2a] hover:bg-black/60',
        className,
      )}
    >
      {BLACK_FRIDAY_COUPON_CODE}
      <span className="flex items-center gap-1 text-xs font-sans font-semibold uppercase tracking-wide text-white/80">
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
            {copiedLabel}
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden />
            {label}
          </>
        )}
      </span>
    </button>
  );
}