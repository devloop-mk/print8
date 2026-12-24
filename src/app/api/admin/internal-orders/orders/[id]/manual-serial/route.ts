import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { updateInternalOrderManualSerial } from '@/lib/internal-orders/db';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

const bodySchema = z.object({
  manualSerial: z.string().max(32).nullable(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Невалиден реден број.' }, { status: 400 });
  }

  try {
    const staffId = staffIdFromRequest(request);
    const order = await updateInternalOrderManualSerial(
      id,
      parsed.data.manualSerial,
      staffId,
    );
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update' },
      { status: 500 },
    );
  }
}