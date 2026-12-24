import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { saveDraft } from '@/lib/internal-orders/db';
import {
  internalOrderDraftSchema,
  zodFieldsToRecord,
} from '@/lib/internal-orders/schemas';
import { staffIdFromRequest } from '@/lib/internal-orders/staff-header';

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = internalOrderDraftSchema.safeParse(body.payload ?? body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Нацртот не може да се зачува — проверете ги ставките.',
          fields: zodFieldsToRecord(parsed.error),
        },
        { status: 400 },
      );
    }

    const result = await saveDraft(parsed.data, {
      draftId: body.draftId,
      staffId: staffIdFromRequest(request),
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save draft' },
      { status: 500 },
    );
  }
}