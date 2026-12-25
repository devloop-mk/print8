import 'server-only';

import { nanoid } from 'nanoid';
import { getSupabaseAdmin, formatSupabaseError } from '@/lib/supabase/client';
import type { InternalAttachmentKind } from './types';

export type InternalOrderAttachmentRecord = {
  id: string;
  orderId: string;
  itemId: string | null;
  kind: InternalAttachmentKind;
  uploadedFileId: string;
  label: string | null;
  originalName: string | null;
  mimeType: string | null;
  createdAt: string;
};

export type PendingInternalAttachment = {
  uploadedFileId: string;
  kind?: InternalAttachmentKind;
  itemId?: string | null;
  label?: string | null;
};

export async function listOrderAttachments(
  orderId: string,
): Promise<InternalOrderAttachmentRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_attachments')
    .select(
      `
      id,
      order_id,
      item_id,
      kind,
      uploaded_file_id,
      label,
      created_at,
      uploaded_files ( original_name, mime_type )
    `,
    )
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  if (error) {
    const { data: plain, error: plainError } = await supabase
      .from('internal_order_attachments')
      .select(
        'id, order_id, item_id, kind, uploaded_file_id, label, created_at',
      )
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });

    if (plainError) {
      throw new Error(formatSupabaseError(plainError));
    }

    return (plain ?? []).map((row) => ({
      id: row.id as string,
      orderId: row.order_id as string,
      itemId: (row.item_id as string | null) ?? null,
      kind: row.kind as InternalAttachmentKind,
      uploadedFileId: row.uploaded_file_id as string,
      label: (row.label as string | null) ?? null,
      originalName: (row.label as string | null) ?? null,
      mimeType: null,
      createdAt: row.created_at as string,
    }));
  }

  return (data ?? []).map((row) => {
    const file = row.uploaded_files as
      | { original_name: string; mime_type: string }
      | { original_name: string; mime_type: string }[]
      | null;
    const fileRow = Array.isArray(file) ? file[0] : file;
    return {
      id: row.id as string,
      orderId: row.order_id as string,
      itemId: (row.item_id as string | null) ?? null,
      kind: row.kind as InternalAttachmentKind,
      uploadedFileId: row.uploaded_file_id as string,
      label: (row.label as string | null) ?? null,
      originalName: fileRow?.original_name ?? null,
      mimeType: fileRow?.mime_type ?? null,
      createdAt: row.created_at as string,
    };
  });
}

export async function linkOrderAttachments(
  orderId: string,
  attachments: PendingInternalAttachment[],
  staffId?: string | null,
): Promise<void> {
  if (attachments.length === 0) return;

  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const rows = attachments.map((a) => ({
    id: nanoid(),
    order_id: orderId,
    item_id: a.itemId ?? null,
    kind: a.kind ?? 'customer_reference',
    uploaded_file_id: a.uploadedFileId,
    label: a.label ?? null,
    created_by_staff_id: staffId ?? null,
    created_at: now,
  }));

  const { error } = await supabase.from('internal_order_attachments').insert(rows);
  if (error) {
    throw new Error(formatSupabaseError(error));
  }
}

export async function addOrderAttachment(
  orderId: string,
  input: PendingInternalAttachment & { staffId?: string | null },
): Promise<void> {
  await linkOrderAttachments(orderId, [input], input.staffId);
}

export async function orderAllowsFileId(
  orderId: string,
  fileId: string,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_attachments')
    .select('id')
    .eq('order_id', orderId)
    .eq('uploaded_file_id', fileId)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  return Boolean(data);
}