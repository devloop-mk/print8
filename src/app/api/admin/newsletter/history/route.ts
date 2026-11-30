import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { listNewsletterBroadcastDeliveries } from '@/lib/db/newsletter-sends';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const broadcastId = request.nextUrl.searchParams.get('broadcastId')?.trim();
  if (!broadcastId) {
    return NextResponse.json(
      { error: 'broadcastId is required' },
      { status: 400 },
    );
  }

  try {
    const deliveries = await listNewsletterBroadcastDeliveries(broadcastId);
    return NextResponse.json({
      deliveries: deliveries.map((item) => ({
        id: item.id,
        subscriberId: item.subscriberId,
        email: item.email,
        status: item.status,
        createdAt: item.createdAt,
      })),
    });
  } catch (err) {
    console.error('[admin/newsletter/history] load failed', err);
    return NextResponse.json(
      { error: 'Failed to load send history' },
      { status: 500 },
    );
  }
}