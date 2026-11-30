import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { subscribeToNewsletter } from '@/lib/db/newsletter';

const emailSchema = z.string().trim().email().max(254);

const addSchema = z.object({
  emails: z.string().trim().min(3).max(50000),
  locale: z.enum(['mk', 'en']).optional().nullable(),
});

function parseEmailList(raw: string): string[] {
  const parts = raw
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(parts)];
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const tokens = parseEmailList(parsed.data.emails);
    if (tokens.length === 0) {
      return NextResponse.json(
        { error: 'No emails provided', code: 'no_emails' },
        { status: 400 },
      );
    }
    if (tokens.length > 200) {
      return NextResponse.json(
        { error: 'Too many emails (max 200 per request)', code: 'too_many' },
        { status: 400 },
      );
    }

    const invalid: string[] = [];
    const valid: string[] = [];
    for (const item of tokens) {
      const check = emailSchema.safeParse(item);
      if (check.success) valid.push(check.data);
      else invalid.push(item);
    }

    if (valid.length === 0) {
      return NextResponse.json(
        { error: 'No valid email addresses', code: 'invalid_emails', invalid },
        { status: 400 },
      );
    }

    let created = 0;
    let alreadyActive = 0;
    const subscribers: {
      id: string;
      email: string;
      locale: string | null;
      status: 'active' | 'unsubscribed';
      createdAt: string;
    }[] = [];

    for (const email of valid) {
      const result = await subscribeToNewsletter({
        email,
        locale: parsed.data.locale ?? null,
      });
      const sub = result.subscriber;
      subscribers.push({
        id: sub.id,
        email: sub.email,
        locale: sub.locale,
        status: sub.status,
        createdAt: sub.createdAt,
      });

      if (result.created) created += 1;
      else alreadyActive += 1;
    }

    return NextResponse.json({
      ok: true,
      created,
      alreadyActive,
      invalid,
      subscribers,
    });
  } catch (err) {
    console.error('[admin/newsletter/subscribers] add failed', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to add subscribers',
      },
      { status: 500 },
    );
  }
}