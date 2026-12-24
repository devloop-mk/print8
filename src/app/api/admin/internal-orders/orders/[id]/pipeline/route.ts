import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { patchOrderPipelineStatus } from '@/lib/internal-orders/db';
import { isPipelineStatus } from '@/lib/internal-orders/pipeline';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  pipelineStatus: z.string(),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success || !isPipelineStatus(parsed.data.pipelineStatus)) {
      return NextResponse.json({ error: 'Invalid pipeline status' }, { status: 400 });
    }

    await patchOrderPipelineStatus(
      id,
      parsed.data.pipelineStatus,
      staffIdFromRequest(request),
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 400 },
    );
  }
}