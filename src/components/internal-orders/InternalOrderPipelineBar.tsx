'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { InternalOrderWithItems } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { PIPELINE_ORDER } from '@/lib/internal-orders/pipeline';
import { pipelineStatusStyle } from '@/lib/internal-orders/pipeline-styles';
import type { InternalPipelineStatus } from '@/lib/internal-orders/types';
import { internalStaffHeaders } from '@/components/internal-orders/InternalStaffBar';
import { InternalOrderPipelineBadge } from '@/components/internal-orders/InternalOrderPipelineBadge';
import { cn } from '@/lib/utils';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';
import { Check, CheckCircle2, Palette, Printer, Truck } from 'lucide-react';

const STEP_ICONS: Record<InternalPipelineStatus, typeof CheckCircle2> = {
  confirmed: CheckCircle2,
  design_ready: Palette,
  printed: Printer,
  dispatched: Truck,
};

export function InternalOrderPipelineBar({ order }: { order: InternalOrderWithItems }) {
  const router = useRouter();
  const [loading, setLoading] = useState<InternalPipelineStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentIndex = PIPELINE_ORDER.indexOf(order.pipelineStatus);

  async function setStatus(status: InternalPipelineStatus) {
    setLoading(status);
    setError(null);
    const res = await fetch(`/api/admin/internal-orders/orders/${order.id}/pipeline`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify({ pipelineStatus: status }),
    });
    const data = await res.json();
    setLoading(null);
    if (!res.ok) {
      setError(
        typeof data.error === 'string'
          ? data.error
          : 'Неуспешно ажурирање на статусот. Проверете дали е применета миграцијата pipeline_status.',
      );
      return;
    }
    router.refresh();
  }

  return (
    <section className="rounded-xl border border-ink-200 bg-gradient-to-b from-white to-ink-50/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
          Статус на нарачката
        </h2>
        <InternalOrderPipelineBadge status={order.pipelineStatus} size="lg" />
      </div>

      <ol className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
        {PIPELINE_ORDER.map((status, index) => {
          const active = order.pipelineStatus === status;
          const done = index < currentIndex;
          const label = internalOrderLabels.pipeline[status];
          const palette = pipelineStatusStyle(status);
          const Icon = STEP_ICONS[status];

          return (
            <li key={status} className="relative flex flex-1 min-w-[7.5rem]">
              {index > 0 ? (
                <span
                  className="absolute -left-1 top-1/2 z-0 hidden h-0.5 w-3 -translate-y-1/2 bg-ink-200 sm:block"
                  aria-hidden
                />
              ) : null}
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void setStatus(status)}
                className={cn(
                  'relative z-[1] flex w-full flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-center text-sm font-semibold transition',
                  active && palette.stepActive,
                  !active && done && palette.stepDone,
                  !active && !done && palette.stepIdle,
                  loading === status && 'opacity-70',
                )}
              >
                {loading === status ? (
                  <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/80">
                    <LoadingIndicator size="sm" />
                  </span>
                ) : null}
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full border-2',
                    active && 'border-current bg-white shadow-sm',
                    done && !active && 'border-current bg-white/90',
                    !active && !done && 'border-ink-200 bg-ink-50',
                  )}
                >
                  {done && !active ? (
                    <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden />
                  ) : (
                    <Icon className="h-5 w-5" aria-hidden />
                  )}
                </span>
                <span className="leading-tight">{label}</span>
                {active ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-current/80">
                    моментално
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  );
}