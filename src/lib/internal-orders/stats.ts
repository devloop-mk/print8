export const INTERNAL_ORDER_STAT_PERIODS = [7, 30, 90, 'all'] as const;

export type InternalOrderStatsPeriod = (typeof INTERNAL_ORDER_STAT_PERIODS)[number];

export type InternalOrderPeriodStats = {
  period: InternalOrderStatsPeriod;
  orderCount: number;
  productCount: number;
  revenueMkd: number;
};

function skopjeDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Skopje',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value ?? 1970),
    month: Number(parts.find((p) => p.type === 'month')?.value ?? 1),
    day: Number(parts.find((p) => p.type === 'day')?.value ?? 1),
  };
}

/** Inclusive range: today in Skopje plus the previous (days - 1) calendar days. */
export function periodStartSkopjeIso(days: number): string {
  const today = skopjeDateParts(new Date());
  const start = new Date(Date.UTC(today.year, today.month - 1, today.day));
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const y = start.getUTCFullYear();
  const m = String(start.getUTCMonth() + 1).padStart(2, '0');
  const d = String(start.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}T00:00:00+01:00`;
}

export function parseInternalOrderStatsPeriod(
  value?: string | null,
): InternalOrderStatsPeriod {
  if (value === '7' || value === '30' || value === '90') {
    return Number(value) as 7 | 30 | 90;
  }
  return 'all';
}

export function periodLabel(period: InternalOrderStatsPeriod): string {
  if (period === 'all') return 'Сите';
  if (period === 7) return '7 дена';
  if (period === 30) return '30 дена';
  return '90 дена';
}