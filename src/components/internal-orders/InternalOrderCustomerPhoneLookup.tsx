'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { InternalCustomerRecord } from '@/lib/internal-orders/types';
import { normalizePhoneMk } from '@/lib/internal-orders/phone';
import { cn } from '@/lib/utils';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';

type LookupResult = {
  customer: InternalCustomerRecord;
  orderCount: number;
};

export function InternalOrderCustomerPhoneLookup({
  phone,
  linkedCustomerId,
  onUseCustomer,
  onClearLink,
}: {
  phone: string;
  linkedCustomerId?: string | null;
  onUseCustomer: (customer: InternalCustomerRecord) => void;
  onClearLink: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [match, setMatch] = useState<LookupResult | null>(null);
  const lastRequested = useRef('');

  useEffect(() => {
    const norm = normalizePhoneMk(phone);
    if (!norm) {
      setMatch(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      lastRequested.current = norm;
      setLoading(true);
      fetch(`/api/admin/internal-orders/customers/lookup?phone=${encodeURIComponent(phone)}`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? 'Lookup failed');
          return data as { customer: InternalCustomerRecord | null; orderCount: number };
        })
        .then((data) => {
          if (normalizePhoneMk(phone) !== lastRequested.current) return;
          if (data.customer) {
            setMatch({ customer: data.customer, orderCount: data.orderCount });
          } else {
            setMatch(null);
          }
        })
        .catch(() => setMatch(null))
        .finally(() => setLoading(false));
    }, 450);

    return () => window.clearTimeout(timer);
  }, [phone]);

  if (loading && !match) {
    return (
      <div className="mt-2 flex items-center gap-2 text-sm text-ink-500">
        <LoadingIndicator size="sm" />
        <span>Проверка во евиденција…</span>
      </div>
    );
  }

  if (!match) return null;

  const isLinked = linkedCustomerId === match.customer.id;

  return (
    <div
      className={cn(
        'mt-3 rounded-lg border px-3 py-3 text-sm',
        isLinked
          ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950'
          : 'border-brand-300 bg-brand-50/80 text-brand-950',
      )}
    >
      <p className="font-semibold">Постоечки клиент во евиденција</p>
      <p className="mt-1">
        {match.customer.fullName}
        {match.customer.phone ? ` · ${match.customer.phone}` : ''}
        {match.customer.instagramUsername ? ` · ${match.customer.instagramUsername}` : ''}
      </p>
      <p className="mt-1 text-ink-600">
        {match.orderCount === 0
          ? 'Нема претходни нарачки.'
          : `${match.orderCount} претходн${match.orderCount === 1 ? 'а' : 'и'} нарачк${match.orderCount === 1 ? 'а' : 'и'}.`}{' '}
        <Link
          href={`/admin/internal-orders/customers/${match.customer.id}`}
          className="font-medium text-brand-800 underline"
          target="_blank"
          rel="noreferrer"
        >
          Види историја
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {!isLinked ? (
          <button
            type="button"
            onClick={() => onUseCustomer(match.customer)}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500"
          >
            Користи го клиентот
          </button>
        ) : (
          <button
            type="button"
            onClick={onClearLink}
            className="rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-50"
          >
            Откажи врска (нов клиент)
          </button>
        )}
      </div>
    </div>
  );
}