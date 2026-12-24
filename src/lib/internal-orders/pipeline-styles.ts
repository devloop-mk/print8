import type { InternalPipelineStatus } from './types';

/** Strong, distinct colors per pipeline step (bg + text + border + ring). */
export const PIPELINE_STATUS_STYLES: Record<
  InternalPipelineStatus,
  { badge: string; stepActive: string; stepDone: string; stepIdle: string; dot: string }
> = {
  confirmed: {
    badge:
      'border border-sky-500 bg-sky-100 text-sky-950 shadow-sm shadow-sky-200/80',
    stepActive: 'border-sky-600 bg-sky-100 text-sky-950 ring-2 ring-sky-300 shadow-sm',
    stepDone: 'border-sky-300 bg-sky-50 text-sky-900',
    stepIdle: 'border-ink-200 bg-white text-ink-500',
    dot: 'bg-sky-500',
  },
  design_ready: {
    badge:
      'border border-amber-500 bg-amber-100 text-amber-950 shadow-sm shadow-amber-200/80',
    stepActive: 'border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-300 shadow-sm',
    stepDone: 'border-amber-300 bg-amber-50 text-amber-900',
    stepIdle: 'border-ink-200 bg-white text-ink-500',
    dot: 'bg-amber-500',
  },
  printed: {
    badge:
      'border border-violet-600 bg-violet-100 text-violet-950 shadow-sm shadow-violet-200/80',
    stepActive: 'border-violet-600 bg-violet-100 text-violet-950 ring-2 ring-violet-300 shadow-sm',
    stepDone: 'border-violet-300 bg-violet-50 text-violet-900',
    stepIdle: 'border-ink-200 bg-white text-ink-500',
    dot: 'bg-violet-600',
  },
  dispatched: {
    badge:
      'border border-emerald-600 bg-emerald-100 text-emerald-950 shadow-sm shadow-emerald-200/80',
    stepActive: 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-300 shadow-sm',
    stepDone: 'border-emerald-400 bg-emerald-50 text-emerald-900',
    stepIdle: 'border-ink-200 bg-white text-ink-500',
    dot: 'bg-emerald-600',
  },
};

export function pipelineStatusStyle(status: InternalPipelineStatus) {
  return PIPELINE_STATUS_STYLES[status];
}