import { buildSearchVariants } from '@/lib/catalog/transliterate';

/** Escape ilike wildcards so user input is matched literally. */
export function escapeIlikePattern(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** PostgREST `.or()` filter: each column × latin/cyrillic search variants. */
export function buildSupabaseIlikeOr(columns: string[], search: string): string {
  const variants = buildSearchVariants(search);
  const parts = new Set<string>();

  for (const column of columns) {
    for (const variant of variants) {
      const escaped = escapeIlikePattern(variant);
      parts.add(`${column}.ilike.%${escaped}%`);
    }
  }

  return [...parts].join(',');
}