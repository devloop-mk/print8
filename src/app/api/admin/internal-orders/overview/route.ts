import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { getOverviewMetrics } from '@/lib/internal-orders/db';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const metrics = await getOverviewMetrics();
    return NextResponse.json({ metrics });
  } catch (err) {
    console.error('[internal-orders/overview]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load overview' },
      { status: 500 },
    );
  }
}