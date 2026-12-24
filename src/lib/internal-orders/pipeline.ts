import type { InternalPipelineStatus } from './types';

export const PIPELINE_ORDER: InternalPipelineStatus[] = [
  'confirmed',
  'design_ready',
  'printed',
  'dispatched',
];

export function isPipelineStatus(value: string): value is InternalPipelineStatus {
  return PIPELINE_ORDER.includes(value as InternalPipelineStatus);
}

export type InternalOrderPipelineFilter = InternalPipelineStatus | 'all';

export function parseInternalOrderPipelineFilter(
  value: string | null | undefined,
): InternalOrderPipelineFilter {
  if (!value || value === 'all') return 'all';
  return isPipelineStatus(value) ? value : 'all';
}