import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { addOrderAttachment, listOrderAttachments } from '@/lib/internal-orders/attachments';
import { getInternalOrder } from '@/lib/internal-orders/db';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  uploadedFileId: z.string().min(1),
  kind: z
    .enum(['customer_reference', 'design_source', 'finished_artwork', 'other'])
    .optional(),
  itemId: z.string().nullable().optional(),
  label: z.string().nullable().optional(),
});

export async function GET(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;
  const { id } = await params;
  try {
    const attachments = await listOrderAttachments(id);
    return NextResponse.json({ attachments });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load attachments' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;
  const order = await getInternalOrder(id);
  if (!order) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    await addOrderAttachment(id, {
      ...parsed.data,
      kind: parsed.data.kind ?? 'customer_reference',
      staffId: staffIdFromRequest(request),
    });

    const attachments = await listOrderAttachments(id);
    return NextResponse.json({ attachments }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload link failed' },
      { status: 500 },
    );
  }
}