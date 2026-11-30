import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import {
  NEWSLETTER_CATALOG_PDF_FILENAME,
  NEWSLETTER_CATALOG_PDF_PUBLIC_FALLBACK,
  NEWSLETTER_CATALOG_PDF_R2_KEY,
} from '@/lib/catalog/newsletter-catalog-pdf';
import { verifyNewsletterCatalogPdfSignature } from '@/lib/catalog/newsletter-catalog-pdf-access';
import { getNewsletterSubscriberByUnsubscribeToken } from '@/lib/db/newsletter';
import {
  isR2Configured,
  isR2NoSuchKeyError,
  r2GetObject,
} from '@/lib/storage/r2-client';
import { checkRateLimit, enforceRateLimit, getClientIp } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

const TOKEN_MIN_LEN = 16;
const TOKEN_MAX_LEN = 80;

async function loadCatalogPdfBytes(): Promise<{
  body: Buffer;
  contentType: string;
}> {
  if (isR2Configured()) {
    try {
      const object = await r2GetObject(NEWSLETTER_CATALOG_PDF_R2_KEY);
      return {
        body: object.body,
        contentType: object.contentType ?? 'application/pdf',
      };
    } catch (error) {
      if (!isR2NoSuchKeyError(error)) throw error;
    }
  }

  const relative = NEWSLETTER_CATALOG_PDF_PUBLIC_FALLBACK.replace(/^\/+/, '');
  const filePath = path.join(process.cwd(), 'public', relative);
  const body = await readFile(filePath);
  return { body, contentType: 'application/pdf' };
}

export async function GET(request: NextRequest) {
  const rateLimited = enforceRateLimit(
    request,
    'newsletter-catalog-pdf',
    40,
    60 * 60 * 1000,
  );
  if (rateLimited) return rateLimited;

  const token = request.nextUrl.searchParams.get('token')?.trim() ?? '';
  const sig = request.nextUrl.searchParams.get('sig');
  if (token.length < TOKEN_MIN_LEN || token.length > TOKEN_MAX_LEN) {
    return NextResponse.json(
      { error: 'Invalid or missing token', code: 'invalid_token' },
      { status: 401 },
    );
  }

  const tokenLimit = checkRateLimit(
    `newsletter-catalog-pdf-token:${token}`,
    25,
    60 * 60 * 1000,
  );
  if (!tokenLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      {
        status: 429,
        headers: tokenLimit.retryAfterSec
          ? { 'Retry-After': String(tokenLimit.retryAfterSec) }
          : undefined,
      },
    );
  }

  try {
    const signedOk = verifyNewsletterCatalogPdfSignature(token, sig);
    const ip = getClientIp(request);

    if (!signedOk) {
      const subscriber = await getNewsletterSubscriberByUnsubscribeToken(token);
      if (!subscriber) {
        return NextResponse.json(
          { error: 'Invalid or missing token', code: 'invalid_token' },
          { status: 401 },
        );
      }
    }

    const ipSubLimit = checkRateLimit(
      signedOk
        ? `newsletter-catalog-pdf-signed:${ip}:${token}`
        : `newsletter-catalog-pdf-ip-sub:${ip}:${token}`,
      15,
      60 * 60 * 1000,
    );
    if (!ipSubLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        {
          status: 429,
          headers: ipSubLimit.retryAfterSec
            ? { 'Retry-After': String(ipSubLimit.retryAfterSec) }
            : undefined,
        },
      );
    }

    const { body, contentType } = await loadCatalogPdfBytes();

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(body.length),
        'Content-Disposition': `attachment; filename="${NEWSLETTER_CATALOG_PDF_FILENAME}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[newsletter] catalog-pdf download failed', error);
    return NextResponse.json(
      { error: 'Download failed', code: 'download_failed' },
      { status: 503 },
    );
  }
}