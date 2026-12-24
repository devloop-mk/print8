import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import {
  deleteInternalOrder,
  getInternalOrder,
  getOrderActivity,
  updateInternalOrder,
} from '@/lib/internal-orders/db';
import { internalOrderSubmitSchema, zodFieldsToRecord } from '@/lib/internal-orders/schemas';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  try {
    const order = await getInternalOrder(id);
    if (!order) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const activity = await getOrderActivity(id);
    return NextResponse.json({ order, activity });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load order' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  let body: { payload?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = internalOrderSubmitSchema.safeParse(body.payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Поправете ги означените полиња.',
        fields: zodFieldsToRecord(parsed.error),
      },
      { status: 400 },
    );
  }

  try {
    const order = await updateInternalOrder(id, parsed.data, {
      staffId: staffIdFromRequest(request),
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update order' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id } = await params;

  let body: { confirm?: string } = {};
  try {
    body = (await request.json()) as { confirm?: string };
  } catch {
    body = {};
  }

  try {
    const order = await getInternalOrder(id);
    if (!order) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const confirm = body.confirm?.trim();
    if (!confirm || confirm !== order.orderNumber) {
      return NextResponse.json(
        { error: 'Внесете го точниот број на нарачка за потврда.' },
        { status: 400 },
      );
    }

    await deleteInternalOrder(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete order' },
      { status: 500 },
    );
  }
}