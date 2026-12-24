import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { listCustomers } from '@/lib/internal-orders/db';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const search = request.nextUrl.searchParams.get('search') ?? undefined;

  try {
    const customers = await listCustomers(search);
    return NextResponse.json({ customers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load customers' },
      { status: 500 },
    );
  }
}