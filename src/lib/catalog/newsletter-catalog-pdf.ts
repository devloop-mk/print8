import { signNewsletterCatalogPdfToken } from '@/lib/catalog/newsletter-catalog-pdf-access';

/** Stable R2 object key — overwrite on catalog updates so email links stay valid. */
export const NEWSLETTER_CATALOG_PDF_R2_KEY = 'email/print8-katalog-current.pdf';

export const NEWSLETTER_CATALOG_PDF_FILENAME = 'PRINT8-katalog.pdf';

/** Local dev fallback when R2 is empty (source file for upload script). */
export const NEWSLETTER_CATALOG_PDF_PUBLIC_FALLBACK =
  '/email/print8-katalog-2027.pdf';

export function buildNewsletterCatalogPdfDownloadUrl(
  siteOrigin: string,
  unsubscribeToken: string,
): string {
  const base = siteOrigin.replace(/\/$/, '');
  const token = encodeURIComponent(unsubscribeToken);
  const sig = encodeURIComponent(signNewsletterCatalogPdfToken(unsubscribeToken));
  return `${base}/api/newsletter/catalog-pdf?token=${token}&sig=${sig}`;
}