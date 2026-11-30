import { createHmac, timingSafeEqual } from 'crypto';
import { getRequiredSecret } from '@/lib/security/secrets';

function catalogPdfSigningSecret(): string {
  return getRequiredSecret('NEWSLETTER_CATALOG_PDF_SIGNING_SECRET', [
    'ADMIN_SESSION_SECRET',
  ]);
}

/** HMAC over the unsubscribe token — proves the link came from our mailer. */
export function signNewsletterCatalogPdfToken(unsubscribeToken: string): string {
  return createHmac('sha256', catalogPdfSigningSecret())
    .update(unsubscribeToken)
    .digest('base64url');
}

export function verifyNewsletterCatalogPdfSignature(
  unsubscribeToken: string,
  signature: string | null | undefined,
): boolean {
  const sig = signature?.trim();
  if (!sig || !unsubscribeToken) return false;

  const expected = signNewsletterCatalogPdfToken(unsubscribeToken);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}