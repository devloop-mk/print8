import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { patchItemProduction } from '@/lib/internal-orders/db';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

type Params = { params: Promise<{ itemId: string }> };

const bodySchema = z.object({
  productionStatus: z
    .enum(['waiting', 'in_progress', 'partial', 'completed', 'problem'])
    .optional(),
  productionQtyDone: z.number().int().min(0).optional(),
  productionNotes: z.string().nullable().optional(),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { itemId } = await params;

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    await patchItemProduction(itemId, {
      ...parsed.data,
      staffId: staffIdFromRequest(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 400 },
    );
  }
}