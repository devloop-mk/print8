import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { getInternalOrderPeriodStats } from '@/lib/internal-orders/db';
import { parseInternalOrderStatsPeriod } from '@/lib/internal-orders/stats';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const period = parseInternalOrderStatsPeriod(
    request.nextUrl.searchParams.get('period'),
  );

  try {
    const stats = await getInternalOrderPeriodStats(period);
    return NextResponse.json({ stats });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load stats' },
      { status: 500 },
    );
  }
}