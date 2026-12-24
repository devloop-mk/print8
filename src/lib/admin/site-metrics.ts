import { getSupabaseAdmin } from '@/lib/supabase/client';
import { db } from '@/lib/db';

export interface SiteMetrics {
  totalPageViews: number;
  pageViewsToday: number;
  pageViewsThisWeek: number;
  pageViewsThisMonth: number;
  uniqueVisitorsToday: number;
  uniqueVisitorsThisWeek: number;
  uniqueVisitorsThisMonth: number;
  byLocale: { mk: number; en: number; other: number };
  topPages: Array<{ path: string; views: number }>;
}

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(days: number) {
  const d = startOfDay();
  d.setDate(d.getDate() - days);
  return d;
}

const empty: SiteMetrics = {
  totalPageViews: 0,
  pageViewsToday: 0,
  pageViewsThisWeek: 0,
  pageViewsThisMonth: 0,
  uniqueVisitorsToday: 0,
  uniqueVisitorsThisWeek: 0,
  uniqueVisitorsThisMonth: 0,
  byLocale: { mk: 0, en: 0, other: 0 },
  topPages: [],
};

type RpcMetrics = {
  totalPageViews: number;
  pageViewsToday: number;
  pageViewsThisWeek: number;
  pageViewsThisMonth: number;
  uniqueVisitorsToday: number;
  uniqueVisitorsThisWeek: number;
  uniqueVisitorsThisMonth: number;
  byLocale: { mk: number; en: number; other: number };
  topPages: Array<{ path: string; views: number }>;
};

function parseRpcPayload(raw: unknown): SiteMetrics | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const locale = o.byLocale as Record<string, unknown> | undefined;
  const top = o.topPages;
  if (!locale || !Array.isArray(top)) return null;

  return {
    totalPageViews: Number(o.totalPageViews) || 0,
    pageViewsToday: Number(o.pageViewsToday) || 0,
    pageViewsThisWeek: Number(o.pageViewsThisWeek) || 0,
    pageViewsThisMonth: Number(o.pageViewsThisMonth) || 0,
    uniqueVisitorsToday: Number(o.uniqueVisitorsToday) || 0,
    uniqueVisitorsThisWeek: Number(o.uniqueVisitorsThisWeek) || 0,
    uniqueVisitorsThisMonth: Number(o.uniqueVisitorsThisMonth) || 0,
    byLocale: {
      mk: Number(locale.mk) || 0,
      en: Number(locale.en) || 0,
      other: Number(locale.other) || 0,
    },
    topPages: top
      .filter((row): row is { path: string; views: number } => {
        return (
          row != null &&
          typeof row === 'object' &&
          typeof (row as { path?: unknown }).path === 'string'
        );
      })
      .map((row) => ({
        path: row.path,
        views: Number(row.views) || 0,
      })),
  };
}

async function getSiteMetricsViaRpc(now: Date): Promise<SiteMetrics | null> {
  const todayStart = startOfDay(now);
  const weekStart = daysAgo(7);
  const monthStart = daysAgo(30);

  const { data, error } = await getSupabaseAdmin().rpc('admin_site_page_view_metrics', {
    p_today_start: todayStart.toISOString(),
    p_week_start: weekStart.toISOString(),
    p_month_start: monthStart.toISOString(),
  });

  if (error) {
    return null;
  }

  return parseRpcPayload(data as RpcMetrics);
}

/** Fallback when RPC migration is not applied yet (exact counts, no 1000-row cap). */
async function getSiteMetricsViaCounts(now: Date): Promise<SiteMetrics> {
  const todayStart = startOfDay(now).toISOString();
  const weekStart = daysAgo(7).toISOString();
  const monthStart = daysAgo(30).toISOString();

  const [
    totalPageViews,
    pageViewsToday,
    pageViewsThisWeek,
    pageViewsThisMonth,
  ] = await Promise.all([
    db.pageViews.countSince(),
    db.pageViews.countSince(todayStart),
    db.pageViews.countSince(weekStart),
    db.pageViews.countSince(monthStart),
  ]);

  const visitorsToday = new Set<string>();
  const visitorsWeek = new Set<string>();
  const visitorsMonth = new Set<string>();
  const pageCounts = new Map<string, number>();
  const byLocale = { mk: 0, en: 0, other: 0 };

  const todayCutoff = new Date(todayStart);

  await db.pageViews.forEachSince(
    weekStart,
    'path, locale, visitor_id, created_at',
    (batch) => {
      for (const row of batch) {
        const visitorId = row.visitor_id as string;
        const path = row.path as string;
        const locale = row.locale as string | null;
        const createdAt = new Date(row.created_at as string);
        visitorsWeek.add(visitorId);
        if (createdAt >= todayCutoff) visitorsToday.add(visitorId);
        pageCounts.set(path, (pageCounts.get(path) ?? 0) + 1);
        if (locale === 'mk') byLocale.mk += 1;
        else if (locale === 'en') byLocale.en += 1;
        else byLocale.other += 1;
      }
    },
  );

  await db.pageViews.forEachSince(monthStart, 'visitor_id', (batch) => {
    for (const row of batch) {
      visitorsMonth.add(row.visitor_id as string);
    }
  });

  return {
    totalPageViews,
    pageViewsToday,
    pageViewsThisWeek,
    pageViewsThisMonth,
    uniqueVisitorsToday: visitorsToday.size,
    uniqueVisitorsThisWeek: visitorsWeek.size,
    uniqueVisitorsThisMonth: visitorsMonth.size,
    byLocale,
    topPages: [...pageCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([path, count]) => ({ path, views: count })),
  };
}

export async function getSiteMetrics(): Promise<SiteMetrics> {
  try {
    const now = new Date();
    const fromRpc = await getSiteMetricsViaRpc(now);
    if (fromRpc) return fromRpc;
    return await getSiteMetricsViaCounts(now);
  } catch {
    return empty;
  }
}