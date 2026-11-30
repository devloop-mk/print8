import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/api-auth';
import {
  countNewsletterSubscribers,
  findNewsletterSubscriberByEmail,
  getActiveNewsletterSubscribersByIds,
  listNewsletterSubscribers,
  subscribeToNewsletter,
} from '@/lib/db/newsletter';
import { sendNewsletterBroadcast } from '@/lib/email/newsletter-email';
import { buildNewsletterDedupeKey } from '@/lib/email/newsletter-dedupe';
import { NEWSLETTER_TEMPLATES } from '@/lib/email/newsletter-templates';
import {
  getNewsletterSubscriberIdsAlreadySent,
  listRecentNewsletterBroadcasts,
  recordNewsletterBroadcast,
} from '@/lib/db/newsletter-sends';

const sendSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(20000),
  subjectEn: z.string().trim().max(160).optional().nullable(),
  bodyEn: z.string().trim().max(20000).optional().nullable(),
  templateId: z.string().trim().max(64).optional().nullable(),
  headline: z.string().trim().max(160).optional().nullable(),
  subtitle: z.string().trim().max(200).optional().nullable(),
  headlineEn: z.string().trim().max(160).optional().nullable(),
  subtitleEn: z.string().trim().max(200).optional().nullable(),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaLabelEn: z.string().trim().max(80).optional().nullable(),
  ctaPath: z.string().trim().max(200).optional().nullable(),
  mode: z.enum(['broadcast', 'test']).default('broadcast'),
  recipientIds: z.array(z.string().trim().min(1).max(64)).max(5000).optional(),
  skipAlreadySent: z.boolean().optional(),
  testEmail: z.string().trim().email().max(254).optional(),
  testLocale: z.enum(['mk', 'en']).optional(),
});

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const dedupeKeyParam = request.nextUrl.searchParams.get('dedupeKey')?.trim();

    const [counts, subscribers] = await Promise.all([
      countNewsletterSubscribers(),
      listNewsletterSubscribers(2000),
    ]);

    let recentSends: Awaited<ReturnType<typeof listRecentNewsletterBroadcasts>> =
      [];
    let alreadySentSubscriberIds: string[] | undefined;
    let historyUnavailable = false;

    try {
      recentSends = await listRecentNewsletterBroadcasts(40);
      if (dedupeKeyParam) {
        alreadySentSubscriberIds =
          await getNewsletterSubscriberIdsAlreadySent(dedupeKeyParam);
      }
    } catch (inner) {
      historyUnavailable = true;
      console.error('[admin/newsletter] history unavailable', inner);
    }

    return NextResponse.json({
      counts,
      historyUnavailable,
      recentSends: recentSends.map((item) => ({
        id: item.id,
        dedupeKey: item.dedupeKey,
        templateId: item.templateId,
        subjectMk: item.subjectMk,
        subjectEn: item.subjectEn,
        sentCount: item.sentCount,
        failedCount: item.failedCount,
        skippedCount: item.skippedCount,
        createdAt: item.createdAt,
      })),
      alreadySentSubscriberIds: alreadySentSubscriberIds ?? undefined,
      subscribers: subscribers.map((item) => ({
        id: item.id,
        email: item.email,
        locale: item.locale,
        status: item.status,
        createdAt: item.createdAt,
        unsubscribedAt: item.unsubscribedAt,
      })),
      templates: NEWSLETTER_TEMPLATES.map((item) => ({
        id: item.id,
        label: item.label,
        labelEn: item.labelEn,
        description: item.description,
        heroImagePath: item.heroImagePath ?? null,
        mk: item.mk,
        en: item.en,
      })),
    });
  } catch (err) {
    console.error('[admin/newsletter] list failed', err);
    return NextResponse.json(
      { error: 'Failed to load subscribers' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid newsletter payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const isTest = parsed.data.mode === 'test';
    const dedupeKey = buildNewsletterDedupeKey({
      templateId: parsed.data.templateId,
      subject: parsed.data.subject,
      body: parsed.data.body,
    });

    let recipients: {
      subscriberId: string;
      email: string;
      unsubscribeToken: string;
      locale?: string | null;
    }[] = [];
    let skippedAlreadySent = 0;

    if (isTest) {
      const testEmail = parsed.data.testEmail?.trim().toLowerCase();
      if (!testEmail) {
        return NextResponse.json(
          { error: 'Test email is required', code: 'test_email_required' },
          { status: 400 },
        );
      }
      let existing = await findNewsletterSubscriberByEmail(testEmail);
      if (!existing) {
        const subscribed = await subscribeToNewsletter({
          email: testEmail,
          locale: parsed.data.testLocale ?? 'mk',
        });
        existing = subscribed.subscriber;
      }
      recipients = [
        {
          subscriberId: existing.id,
          email: existing.email,
          unsubscribeToken: existing.unsubscribeToken,
          locale: parsed.data.testLocale ?? existing.locale ?? 'mk',
        },
      ];
    } else {
      const selected = await getActiveNewsletterSubscribersByIds(
        parsed.data.recipientIds ?? [],
      );
      if (selected.length === 0) {
        return NextResponse.json(
          { error: 'No recipients selected', code: 'no_recipients' },
          { status: 400 },
        );
      }

      let pool = selected;

      if (parsed.data.skipAlreadySent) {
        const alreadySent = new Set(
          await getNewsletterSubscriberIdsAlreadySent(dedupeKey),
        );
        const before = pool.length;
        pool = pool.filter((item) => !alreadySent.has(item.id));
        skippedAlreadySent = before - pool.length;
      }

      if (pool.length === 0) {
        return NextResponse.json(
          {
            error: 'All selected recipients already received this campaign',
            code: 'all_already_sent',
            skipped: skippedAlreadySent,
          },
          { status: 400 },
        );
      }

      recipients = pool.map((item) => ({
        subscriberId: item.id,
        email: item.email,
        unsubscribeToken: item.unsubscribeToken,
        locale: item.locale,
      }));
    }

    const result = await sendNewsletterBroadcast({
      subject: isTest ? `[TEST] ${parsed.data.subject}` : parsed.data.subject,
      body: parsed.data.body,
      subjectEn: isTest
        ? parsed.data.subjectEn
          ? `[TEST] ${parsed.data.subjectEn}`
          : parsed.data.subjectEn
        : parsed.data.subjectEn,
      bodyEn: parsed.data.bodyEn,
      templateId: parsed.data.templateId,
      headline: parsed.data.headline,
      subtitle: parsed.data.subtitle,
      headlineEn: parsed.data.headlineEn,
      subtitleEn: parsed.data.subtitleEn,
      ctaLabel: parsed.data.ctaLabel,
      ctaLabelEn: parsed.data.ctaLabelEn,
      ctaPath: parsed.data.ctaPath,
      recipients,
    });

    let broadcastId: string | null = null;
    if (!isTest) {
      try {
        const existingSent = new Set(
          await getNewsletterSubscriberIdsAlreadySent(dedupeKey),
        );
        broadcastId = await recordNewsletterBroadcast({
          dedupeKey,
          templateId: parsed.data.templateId,
          subjectMk: parsed.data.subject,
          subjectEn: parsed.data.subjectEn,
          sentCount: result.sent,
          failedCount: result.failed,
          skippedCount: skippedAlreadySent,
          deliveries: result.outcomes
            .filter((item) => item.subscriberId)
            .filter(
              (item) =>
                !item.ok || !existingSent.has(item.subscriberId as string),
            )
            .map((item) => ({
              subscriberId: item.subscriberId!,
              email: item.email,
              status: item.ok ? 'sent' : 'failed',
            })),
        });
      } catch (recordError) {
        console.error('[admin/newsletter] history record failed', recordError);
      }
    }

    return NextResponse.json({
      ok: true,
      recipientCount: recipients.length,
      skipped: skippedAlreadySent,
      dedupeKey,
      broadcastId,
      sent: result.sent,
      failed: result.failed,
    });
  } catch (err) {
    console.error('[admin/newsletter] send failed', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to send newsletter',
      },
      { status: 500 },
    );
  }
}
