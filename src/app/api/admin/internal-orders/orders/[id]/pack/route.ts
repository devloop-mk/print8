import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { markOrderPacked } from '@/lib/internal-orders/db';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  try {
    await markOrderPacked(id, staffIdFromRequest(request));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Pack failed' },
      { status: 400 },
    );
  }
}