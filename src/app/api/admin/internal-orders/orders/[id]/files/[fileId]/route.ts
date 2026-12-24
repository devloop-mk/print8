import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { orderAllowsFileId } from '@/lib/internal-orders/attachments';
import { getUploadedFile } from '@/lib/upload';
import { serveUploadedFile } from '@/lib/upload/serve-uploaded-file';
import {
  contentDispositionAttachment,
  contentDispositionInline,
} from '@/lib/security/sanitize';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; fileId: string }> },
) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const { id, fileId } = await params;

  try {
    const allowed = await orderAllowsFileId(id, fileId);
    if (!allowed) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const file = await getUploadedFile(fileId);
    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const asDownload = request.nextUrl.searchParams.get('download') === '1';
    const served = await serveUploadedFile(file, { preferOriginal: asDownload });

    return new NextResponse(new Uint8Array(served.body), {
      headers: {
        'Content-Type': served.contentType,
        'Content-Length': String(served.body.length),
        'Content-Disposition': asDownload
          ? contentDispositionAttachment(served.filename)
          : contentDispositionInline(served.filename),
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to serve file' },
      { status: 500 },
    );
  }
}