import { nanoid } from 'nanoid';
import { getSupabaseAdmin } from '@/lib/supabase/client';

export type NewsletterBroadcastSummary = {
  id: string;
  dedupeKey: string;
  templateId: string | null;
  subjectMk: string;
  subjectEn: string | null;
  isTest: boolean;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  createdAt: string;
};

export type NewsletterBroadcastDelivery = {
  id: string;
  broadcastId: string;
  dedupeKey: string;
  subscriberId: string;
  email: string;
  status: 'sent' | 'failed';
  createdAt: string;
};

type BroadcastRow = {
  id: string;
  dedupe_key: string;
  template_id: string | null;
  subject_mk: string;
  subject_en: string | null;
  is_test: boolean;
  sent_count: number;
  failed_count: number;
  skipped_count: number;
  created_at: string;
};

type DeliveryRow = {
  id: string;
  broadcast_id: string;
  dedupe_key: string;
  subscriber_id: string;
  email: string;
  status: 'sent' | 'failed';
  created_at: string;
};

function mapBroadcast(row: BroadcastRow): NewsletterBroadcastSummary {
  return {
    id: row.id,
    dedupeKey: row.dedupe_key,
    templateId: row.template_id,
    subjectMk: row.subject_mk,
    subjectEn: row.subject_en,
    isTest: row.is_test,
    sentCount: row.sent_count,
    failedCount: row.failed_count,
    skippedCount: row.skipped_count,
    createdAt: row.created_at,
  };
}

function mapDelivery(row: DeliveryRow): NewsletterBroadcastDelivery {
  return {
    id: row.id,
    broadcastId: row.broadcast_id,
    dedupeKey: row.dedupe_key,
    subscriberId: row.subscriber_id,
    email: row.email,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function listRecentNewsletterBroadcasts(
  limit = 40,
): Promise<NewsletterBroadcastSummary[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('newsletter_broadcasts')
    .select('*')
    .eq('is_test', false)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return ((data ?? []) as BroadcastRow[]).map(mapBroadcast);
}

export async function listNewsletterBroadcastDeliveries(
  broadcastId: string,
): Promise<NewsletterBroadcastDelivery[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('newsletter_broadcast_deliveries')
    .select('*')
    .eq('broadcast_id', broadcastId)
    .order('email', { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as DeliveryRow[]).map(mapDelivery);
}

export async function getNewsletterSubscriberIdsAlreadySent(
  dedupeKey: string,
): Promise<string[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('newsletter_broadcast_deliveries')
    .select('subscriber_id')
    .eq('dedupe_key', dedupeKey)
    .eq('status', 'sent');

  if (error) throw new Error(error.message);
  const ids = new Set<string>();
  for (const row of data ?? []) {
    const id = (row as { subscriber_id: string }).subscriber_id;
    if (id) ids.add(id);
  }
  return [...ids];
}

export async function recordNewsletterBroadcast(input: {
  dedupeKey: string;
  templateId?: string | null;
  subjectMk: string;
  subjectEn?: string | null;
  isTest?: boolean;
  sentCount: number;
  failedCount: number;
  skippedCount?: number;
  deliveries: {
    subscriberId: string;
    email: string;
    status: 'sent' | 'failed';
  }[];
}): Promise<string> {
  const broadcastId = nanoid();
  const supabase = getSupabaseAdmin();

  const { error: broadcastError } = await supabase.from('newsletter_broadcasts').insert({
    id: broadcastId,
    dedupe_key: input.dedupeKey,
    template_id: input.templateId ?? null,
    subject_mk: input.subjectMk,
    subject_en: input.subjectEn ?? null,
    is_test: input.isTest ?? false,
    sent_count: input.sentCount,
    failed_count: input.failedCount,
    skipped_count: input.skippedCount ?? 0,
    created_at: new Date().toISOString(),
  });

  if (broadcastError) throw new Error(broadcastError.message);

  if (input.deliveries.length === 0) return broadcastId;

  const rows = input.deliveries.map((item) => ({
    id: nanoid(),
    broadcast_id: broadcastId,
    dedupe_key: input.dedupeKey,
    subscriber_id: item.subscriberId,
    email: item.email,
    status: item.status,
    created_at: new Date().toISOString(),
  }));

  const chunkSize = 200;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from('newsletter_broadcast_deliveries').insert(chunk);
    if (error) throw new Error(error.message);
  }

  return broadcastId;
}