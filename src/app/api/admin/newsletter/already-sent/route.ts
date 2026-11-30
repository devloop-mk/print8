import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { getNewsletterSubscriberIdsAlreadySent } from '@/lib/db/newsletter-sends';
import { buildNewsletterDedupeKey } from '@/lib/email/newsletter-dedupe';

const schema = z.object({
  templateId: z.string().trim().max(64).optional().nullable(),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(20000),
});

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const dedupeKey = buildNewsletterDedupeKey({
      templateId: parsed.data.templateId,
      subject: parsed.data.subject,
      body: parsed.data.body,
    });

    let subscriberIds: string[] = [];
    try {
      subscriberIds = await getNewsletterSubscriberIdsAlreadySent(dedupeKey);
    } catch (inner) {
      console.error('[admin/newsletter/already-sent] query failed', inner);
      return NextResponse.json({ dedupeKey, subscriberIds: [], unavailable: true });
    }

    return NextResponse.json({ dedupeKey, subscriberIds });
  } catch (err) {
    console.error('[admin/newsletter/already-sent] failed', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}