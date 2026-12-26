'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { PIPELINE_ORDER } from '@/lib/internal-orders/pipeline';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { pipelineStatusStyle } from '@/lib/internal-orders/pipeline-styles';
import { parseInternalOrderPipelineFilter } from '@/lib/internal-orders/pipeline';
import { parseInternalOrderPriorityFilter } from '@/lib/internal-orders/list-filters';
import { cn } from '@/lib/utils';

export function InternalOrdersListFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const activePipeline = parseInternalOrderPipelineFilter(searchParams.get('pipeline'));
  const activePriority = parseInternalOrderPriorityFilter(searchParams.get('priority'));

  function apply(next: { pipeline?: string; priority?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value == null || value === '' || value === 'all') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    params.delete('page');
    startTransition(() => {
      router.push(`/admin/internal-orders/orders?${params.toString()}`);
    });
  }

  const filtersActive = activePipeline !== 'all' || activePriority !== 'all';

  return (
    <div className={cn('space-y-3', isPending && 'opacity-70')}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Статус</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => apply({ pipeline: 'all' })}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              activePipeline === 'all'
                ? 'border-brand-600 bg-brand-100 text-brand-900'
                : 'border-ink-200 bg-white text-ink-600 hover:border-brand-300',
            )}
          >
            Сите
          </button>
          {PIPELINE_ORDER.map((status) => {
            const selected = activePipeline === status;
            const styles = pipelineStatusStyle(status);
            return (
              <button
                key={status}
                type="button"
                onClick={() => apply({ pipeline: status })}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                  selected
                    ? styles.badge
                    : 'border border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                )}
              >
                {internalOrderLabels.pipeline[status]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Приоритет</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => apply({ priority: 'all' })}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              activePriority === 'all'
                ? 'border-brand-600 bg-brand-100 text-brand-900'
                : 'border-ink-200 bg-white text-ink-600 hover:border-brand-300',
            )}
          >
            Сите
          </button>
          <button
            type="button"
            onClick={() => apply({ priority: 'normal' })}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              activePriority === 'normal'
                ? 'border-ink-400 bg-ink-100 text-ink-900'
                : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
            )}
          >
            {internalOrderLabels.priority.normal}
          </button>
          <button
            type="button"
            onClick={() => apply({ priority: 'urgent' })}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              activePriority === 'urgent'
                ? 'border-red-500 bg-red-100 text-red-950'
                : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
            )}
          >
            {internalOrderLabels.priority.urgent}
          </button>
        </div>
      </div>

      {filtersActive ? (
        <button
          type="button"
          onClick={() => apply({ pipeline: 'all', priority: 'all' })}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          Исчисти филтри
        </button>
      ) : null}
    </div>
  );
}