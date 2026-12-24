'use client';

import { useCallback, useEffect, useState, type DragEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '@/lib/upload/constants';
import { internalStaffHeaders } from '@/components/internal-orders/InternalStaffBar';
import type { InternalAttachmentKind, InternalOrderAttachmentView } from '@/lib/internal-orders/types';
import { cn } from '@/lib/utils';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';

type PendingFile = {
  uploadedFileId: string;
  originalName: string;
  kind: InternalAttachmentKind;
};

const KIND_LABELS: Record<InternalAttachmentKind, string> = {
  customer_reference: 'Референца од клиент',
  design_source: 'Материјал за дизајн',
  finished_artwork: 'Готов дизајн',
  other: 'Друго',
};

export function InternalOrderDesignUpload({
  orderId,
  initialAttachments = [],
  pendingFiles,
  onPendingChange,
}: {
  orderId?: string;
  initialAttachments?: InternalOrderAttachmentView[];
  pendingFiles?: PendingFile[];
  onPendingChange?: (files: PendingFile[]) => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState(initialAttachments);
  const [kind, setKind] = useState<InternalAttachmentKind>('customer_reference');
  const [dragOver, setDragOver] = useState(false);

  const refreshSession = useCallback(async () => {
    const res = await fetch('/api/admin/internal-orders/upload-session', {
      method: 'POST',
      headers: internalStaffHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Session failed');
    setToken(data.token);
    return data.token as string;
  }, []);

  useEffect(() => {
    refreshSession()
      .catch(() => setError('Не може да се отвори сесија за прикачување.'))
      .finally(() => setSessionLoading(false));
  }, [refreshSession]);

  async function uploadFile(file: File) {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError('Дозволени се JPG, PNG, WebP или PDF.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('Фајлот е преголем (макс. 10 MB).');
      return;
    }

    let uploadToken = token;
    if (!uploadToken) {
      uploadToken = await refreshSession();
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('token', uploadToken);

    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) {
      setUploading(false);
      setError(data.error ?? 'Неуспешно прикачување');
      return;
    }

    const fileId = data.fileId as string;
    const originalName = (data.originalName as string) ?? file.name;

    if (orderId) {
      const linkRes = await fetch(`/api/admin/internal-orders/orders/${orderId}/attachments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...internalStaffHeaders(),
        },
        body: JSON.stringify({
          uploadedFileId: fileId,
          kind,
          label: originalName,
        }),
      });
      const linkData = await linkRes.json();
      setUploading(false);
      if (!linkRes.ok) {
        setError(typeof linkData.error === 'string' ? linkData.error : 'Неуспешно врзување');
        return;
      }
      setAttachments(linkData.attachments ?? []);
    } else {
      const next = [
        ...(pendingFiles ?? []),
        { uploadedFileId: fileId, originalName, kind },
      ];
      onPendingChange?.(next);
      setUploading(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) void uploadFile(file);
  }

  const allPending = pendingFiles ?? [];
  const showList = orderId ? attachments : allPending;

  return (
    <div className="space-y-3">
      <UploadField label="Тип на слика">
        <select
          className="w-full rounded-md border border-ink-300 px-3 py-2 text-sm"
          value={kind}
          onChange={(e) => setKind(e.target.value as InternalAttachmentKind)}
        >
          {Object.entries(KIND_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </UploadField>

      <UploadField
        label="Прикачи фотографија / PDF"
        hint="Влечи и пушти или избери фајл · JPG, PNG, WebP, PDF"
      >
        <DesignDropZone
          dragOver={dragOver}
          sessionLoading={sessionLoading}
          uploading={uploading}
          onDrop={onDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onFile={(f) => void uploadFile(f)}
        />
      </UploadField>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {showList.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(orderId ? attachments : []).map((att) => (
            <AttachmentCard key={att.id} orderId={orderId!} attachment={att} />
          ))}
          {!orderId &&
            allPending.map((p) => (
              <li
                key={p.uploadedFileId}
                className="rounded-lg border border-ink-200 bg-ink-50 px-3 py-2 text-sm"
              >
                <p className="font-medium text-ink-900">{p.originalName}</p>
                <p className="text-xs text-ink-500">{KIND_LABELS[p.kind]}</p>
              </li>
            ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">Нема прикачени слики за дизајн.</p>
      )}
    </div>
  );
}

function AttachmentCard({
  orderId,
  attachment,
}: {
  orderId: string;
  attachment: InternalOrderAttachmentView;
}) {
  const src = `/api/admin/internal-orders/orders/${orderId}/files/${attachment.uploadedFileId}`;
  const isImage = attachment.mimeType?.startsWith('image/');

  return (
    <li className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      {isImage ? (
        <a href={src} target="_blank" rel="noreferrer" className="block bg-ink-100">
          <Image
            src={src}
            alt={attachment.originalName ?? 'Прилог'}
            width={320}
            height={200}
            className="h-36 w-full object-contain"
            unoptimized
          />
        </a>
      ) : (
        <a
          href={`${src}?download=1`}
          className="flex h-36 items-center justify-center bg-ink-100 text-sm text-brand-800 underline"
        >
          {attachment.originalName ?? 'PDF'}
        </a>
      )}
      <AttachmentMeta attachment={attachment} />
    </li>
  );
}

function AttachmentMeta({ attachment }: { attachment: InternalOrderAttachmentView }) {
  return (
    <AttachmentCaption
      title={KIND_LABELS[attachment.kind]}
      name={attachment.originalName ?? attachment.label ?? 'Прилог'}
    />
  );
}

function AttachmentCaption({ title, name }: { title: string; name: string }) {
  return (
    <div className="px-2 py-2 text-xs">
      <p className="font-semibold text-ink-700">{title}</p>
      <p className="truncate text-ink-500">{name}</p>
    </div>
  );
}

function UploadField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-ink-800">{label}</p>
      {hint ? <p className="text-xs text-ink-500">{hint}</p> : null}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function DesignDropZone({
  dragOver,
  sessionLoading,
  uploading,
  onDrop,
  onDragOver,
  onDragLeave,
  onFile,
}: {
  dragOver: boolean;
  sessionLoading: boolean;
  uploading: boolean;
  onDrop: (e: DragEvent) => void;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: () => void;
  onFile: (file: File) => void;
}) {
  const inputId = 'internal-order-design-file';
  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      className={cn(
        'flex min-h-[7rem] flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition',
        dragOver ? 'border-brand-500 bg-brand-50' : 'border-ink-300 bg-ink-50/50',
      )}
    >
      {sessionLoading || uploading ? (
        <LoadingIndicator size="sm" label={uploading ? 'Се прикачува…' : 'Се подготвува…'} />
      ) : (
        <>
          <label
            htmlFor={inputId}
            className="cursor-pointer rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500"
          >
            Избери фајл
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
              e.target.value = '';
            }}
          />
        </>
      )}
    </div>
  );
}