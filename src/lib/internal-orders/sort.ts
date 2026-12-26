export const INTERNAL_ORDER_SORT_COLUMNS = [
  'order_number',
  'manual_serial',
  'customer_name',
  'pipeline_status',
  'priority',
  'total_mkd',
  'submitted_at',
] as const;

export type InternalOrderSortColumn = (typeof INTERNAL_ORDER_SORT_COLUMNS)[number];

export type InternalOrderSortDir = 'asc' | 'desc';

const DEFAULT_SORT: InternalOrderSortColumn = 'submitted_at';
const DEFAULT_DIR: InternalOrderSortDir = 'desc';

export function parseInternalOrderSort(
  sort?: string | null,
  sortDir?: string | null,
): { column: InternalOrderSortColumn; direction: InternalOrderSortDir } {
  const column = INTERNAL_ORDER_SORT_COLUMNS.includes(sort as InternalOrderSortColumn)
    ? (sort as InternalOrderSortColumn)
    : DEFAULT_SORT;

  const direction: InternalOrderSortDir =
    sortDir === 'asc' || sortDir === 'desc' ? sortDir : DEFAULT_DIR;

  return { column, direction };
}

export function toggleSortDirection(
  column: InternalOrderSortColumn,
  activeColumn: InternalOrderSortColumn,
  activeDir: InternalOrderSortDir,
): InternalOrderSortDir {
  if (column === activeColumn) {
    return activeDir === 'asc' ? 'desc' : 'asc';
  }
  if (column === 'submitted_at') {
    return 'desc';
  }
  if (column === 'total_mkd') {
    return 'desc';
  }
  return 'asc';
}