import type { InternalPriority } from './types';

export type InternalOrderPriorityFilter = InternalPriority | 'all';

export function parseInternalOrderPriorityFilter(
  value: string | null | undefined,
): InternalOrderPriorityFilter {
  if (!value || value === 'all') return 'all';
  if (value === 'normal' || value === 'urgent') return value;
  return 'all';
}