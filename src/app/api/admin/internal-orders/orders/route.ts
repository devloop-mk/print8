import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { listInternalOrders, submitInternalOrder } from '@/lib/internal-orders/db';
import {
  internalOrderSubmitSchema,
  zodFieldsToRecord,
} from '@/lib/internal-orders/schemas';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';
import { parseInternalOrderSort } from '@/lib/internal-orders/sort';
import { parseInternalOrderStatsPeriod } from '@/lib/internal-orders/stats';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const params = request.nextUrl.searchParams;
  const search = params.get('search') ?? undefined;
  const lifecycle = params.get('lifecycle') ?? undefined;
  const page = Number(params.get('page') ?? '1');
  const { column, direction } = parseInternalOrderSort(
    params.get('sort'),
    params.get('sortDir'),
  );
  const statsPeriod = parseInternalOrderStatsPeriod(params.get('period'));

  try {
    const result = await listInternalOrders({
      search,
      lifecycle,
      page: Number.isFinite(page) ? page : 1,
      sortColumn: column,
      sortDir: direction,
      statsPeriod,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list orders' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = internalOrderSubmitSchema.safeParse(body.payload ?? body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Поправете ги означените полиња пред потврда.',
          fields: zodFieldsToRecord(parsed.error),
        },
        { status: 400 },
      );
    }

    const staffId = staffIdFromRequest(request);
    const order = await submitInternalOrder(parsed.data, {
      draftId: body.draftId,
      staffId,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit order' },
      { status: 500 },
    );
  }
}