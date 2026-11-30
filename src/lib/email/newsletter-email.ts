import { buildNewsletterCatalogPdfDownloadUrl } from '@/lib/catalog/newsletter-catalog-pdf';
import { getCanonicalSiteUrl, localePath } from '@/lib/seo/site';
import type { Locale } from '@/i18n/routing';
import {
  getNewsletterTemplate,
  type NewsletterTemplate,
  type NewsletterTemplateLocaleCopy,
} from '@/lib/email/newsletter-templates';
import {
  EMAIL_BRAND as BRAND,
  escapeHtml,
  getBrevoClient,
  getNewsletterFromAddress,
  sendTransactionalEmail,
} from '@/lib/email/email-client';

export function buildNewsletterUnsubscribeUrl(
  token: string,
  locale: string | null | undefined,
) {
  const resolved: Locale = locale === 'en' ? 'en' : 'mk';
  return `${getCanonicalSiteUrl()}${localePath(resolved, '/newsletter/unsubscribe')}?token=${encodeURIComponent(token)}`;
}

/** Plain-text blocks for admin preview (same rules as HTML body). */
export type NewsletterBodyBlock =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'heading'; title: string; lines: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'highlight'; lines: string[] }
  | { kind: 'divider' };

const HIGHLIGHT_PREFIX = /^>>>\s*/;
const HEADING_PREFIX = /^##\s+/;
const LIST_ITEM_PREFIX = /^[-•]\s+/;

function splitNewsletterBodyBlocks(body: string): NewsletterBodyBlock[] {
  const rawBlocks = body.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const blocks: NewsletterBodyBlock[] = [];

  for (const block of rawBlocks) {
    if (block === '---') {
      blocks.push({ kind: 'divider' });
      continue;
    }

    const lines = block.split('\n').map((line) => line.trimEnd());

    if (HIGHLIGHT_PREFIX.test(lines[0] ?? '')) {
      const content = lines.map((line, index) =>
        index === 0 ? line.replace(HIGHLIGHT_PREFIX, '') : line,
      );
      blocks.push({ kind: 'highlight', lines: content.filter((l) => l.length > 0) });
      continue;
    }

    if (HEADING_PREFIX.test(lines[0] ?? '')) {
      const title = (lines[0] ?? '').replace(HEADING_PREFIX, '').trim();
      const rest = lines.slice(1).filter((line) => line.trim().length > 0);
      blocks.push({ kind: 'heading', title, lines: rest });
      continue;
    }

    const nonEmpty = lines.filter((line) => line.trim().length > 0);
    if (
      nonEmpty.length > 0 &&
      nonEmpty.every((line) => LIST_ITEM_PREFIX.test(line.trim()))
    ) {
      blocks.push({
        kind: 'list',
        items: nonEmpty.map((line) => line.trim().replace(LIST_ITEM_PREFIX, '')),
      });
      continue;
    }

    blocks.push({ kind: 'paragraph', lines: nonEmpty });
  }

  return blocks;
}

export function parseNewsletterBodyBlocks(body: string): NewsletterBodyBlock[] {
  return splitNewsletterBodyBlocks(body);
}

function paragraphHtml(lines: string[], marginBottom = '14px') {
  const inner = lines.map((line) => escapeHtml(line)).join('<br/>');
  return `<p style="margin:0 0 ${marginBottom};font-size:15px;line-height:1.65;color:${BRAND.ink};">${inner}</p>`;
}

function listBlockHtml(items: string[]) {
  const rows = items
    .map(
      (item) => `<tr>
        <td valign="top" width="18" style="padding:0 0 8px;font-size:15px;line-height:1.5;color:${BRAND.primary};">•</td>
        <td style="padding:0 0 8px;font-size:15px;line-height:1.55;color:${BRAND.ink};">${escapeHtml(item)}</td>
      </tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-collapse:collapse;">
    <tr>
      <td style="padding:14px 16px 6px;background:${BRAND.surface};border:1px solid ${BRAND.border};border-left:4px solid ${BRAND.primary};border-radius:6px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>
      </td>
    </tr>
  </table>`;
}

function highlightBlockHtml(lines: string[]) {
  const title = lines[0] ?? '';
  const rest = lines.slice(1);
  const titleHtml = title
    ? `<p style="margin:0 0 ${rest.length ? '8px' : '0'};font-size:14px;font-weight:700;line-height:1.4;color:${BRAND.primaryDark};">${escapeHtml(title)}</p>`
    : '';
  const restHtml =
    rest.length > 0
      ? `<p style="margin:0;font-size:14px;line-height:1.6;color:${BRAND.ink};">${rest.map((line) => escapeHtml(line)).join('<br/>')}</p>`
      : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-collapse:collapse;">
    <tr>
      <td style="padding:16px 18px;background:#fff8f3;border:1px solid #fcd9bd;border-left:4px solid ${BRAND.accent};border-radius:6px;">
        ${titleHtml}${restHtml}
      </td>
    </tr>
  </table>`;
}

function headingBlockHtml(title: string, lines: string[]) {
  const head = `<h2 style="margin:22px 0 10px;font-size:17px;line-height:1.35;font-weight:700;color:${BRAND.primaryDark};">${escapeHtml(title)}</h2>`;
  const follow =
    lines.length > 0 ? paragraphHtml(lines, '16px') : '';
  return head + follow;
}

function dividerHtml() {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;border-collapse:collapse;">
    <tr>
      <td style="height:1px;line-height:1px;font-size:0;background:${BRAND.border};">&nbsp;</td>
    </tr>
  </table>`;
}

function blockToHtml(block: NewsletterBodyBlock): string {
  switch (block.kind) {
    case 'divider':
      return dividerHtml();
    case 'list':
      return listBlockHtml(block.items);
    case 'highlight':
      return highlightBlockHtml(block.lines);
    case 'heading':
      return headingBlockHtml(block.title, block.lines);
    case 'paragraph':
      return paragraphHtml(block.lines);
    default:
      return '';
  }
}

export function toNewsletterHtmlParagraphs(body: string) {
  return splitNewsletterBodyBlocks(body).map(blockToHtml).join('');
}

function resolveLocale(locale: string | null | undefined): Locale {
  return locale === 'en' ? 'en' : 'mk';
}

function pickTemplateCopy(
  template: NewsletterTemplate,
  locale: Locale,
): NewsletterTemplateLocaleCopy {
  return locale === 'en' ? template.en : template.mk;
}

const NEWSLETTER_LOGO_PATH = '/email/newsletter-logo.png';

function getNewsletterHostedAssetUrl(path: string) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const cdn = process.env.NEXT_PUBLIC_ASSETS_CDN_URL?.replace(/\/$/, '');
  if (cdn && normalized.startsWith('/email/')) {
    return `${cdn}${normalized}`;
  }
  return `${getCanonicalSiteUrl()}${normalized}`;
}

export function getNewsletterLogoUrl() {
  return getNewsletterHostedAssetUrl(NEWSLETTER_LOGO_PATH);
}

export function buildBrandedNewsletterHtml(options: {
  locale: Locale;
  headline: string;
  subtitle?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  pdfDownloadLabel?: string;
  pdfDownloadUrl?: string;
  heroImageUrl?: string;
  unsubscribeUrl?: string;
  hideUnsubscribeFooter?: boolean;
}) {
  const isMk = options.locale !== 'en';
  const showUnsubscribeFooter = !options.hideUnsubscribeFooter;
  const unsubscribeLabel = isMk ? 'Откажи ја претплатата' : 'Unsubscribe';
  const footerNote = isMk
    ? 'Го добивате овој е-маил бидејќи се претплативте на Print 8.'
    : 'You are receiving this email because you subscribed to Print 8.';
  const logoUrl = getNewsletterLogoUrl();
  const phoneLabel = isMk ? 'Тел' : 'Phone';
  const webLabel = isMk ? 'Веб' : 'Web';

  const ctaBlock =
    options.ctaLabel && options.ctaUrl
      ? `<tr>
          <td align="center" style="padding:8px 32px ${options.pdfDownloadUrl ? '12px' : '32px'};">
            <a href="${escapeHtml(options.ctaUrl)}" style="display:inline-block;background:${BRAND.accent};color:${BRAND.white};text-decoration:none;font-size:15px;font-weight:700;letter-spacing:0.02em;padding:14px 28px;border-radius:6px;">
              ${escapeHtml(options.ctaLabel)}
            </a>
          </td>
        </tr>`
      : '';

  const pdfCtaBlock =
    options.pdfDownloadLabel && options.pdfDownloadUrl
      ? `<tr>
          <td align="center" style="padding:4px 32px 32px;">
            <a href="${escapeHtml(options.pdfDownloadUrl)}" style="display:inline-block;background:${BRAND.white};color:${BRAND.primary};text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.02em;padding:12px 24px;border-radius:6px;border:2px solid ${BRAND.primary};">
              ${escapeHtml(options.pdfDownloadLabel)}
            </a>
          </td>
        </tr>`
      : '';

  const heroBlock =
    options.heroImageUrl && options.ctaUrl
      ? `<tr>
          <td style="padding:0;font-size:0;line-height:0;">
            <a href="${escapeHtml(options.ctaUrl)}" style="display:block;">
              <img src="${escapeHtml(options.heroImageUrl)}" alt="${escapeHtml(options.headline)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />
            </a>
          </td>
        </tr>`
      : options.heroImageUrl
        ? `<tr>
          <td style="padding:0;font-size:0;line-height:0;">
            <img src="${escapeHtml(options.heroImageUrl)}" alt="${escapeHtml(options.headline)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />
          </td>
        </tr>`
        : '';

  return `<!DOCTYPE html>
<html lang="${options.locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.headline)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.surface};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:${BRAND.surface};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:600px;background:${BRAND.white};border:1px solid ${BRAND.border};">
          <tr>
            <td style="height:6px;line-height:6px;font-size:0;background:${BRAND.accent};">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:28px 32px 26px;background:${BRAND.primaryDark};">
              <img src="${escapeHtml(logoUrl)}" alt="Print 8" width="168" height="45" style="display:block;width:168px;height:auto;border:0;margin:0 0 18px;" />
              ${
                options.subtitle
                  ? `<p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f4c7a8;">${escapeHtml(options.subtitle)}</p>`
                  : `<p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#b9d5e9;">Print 8</p>`
              }
              <h1 style="margin:0;font-size:26px;line-height:1.25;font-weight:700;color:${BRAND.white};">${escapeHtml(options.headline)}</h1>
            </td>
          </tr>
          ${heroBlock}
          <tr>
            <td style="padding:28px 32px 12px;">
              ${options.bodyHtml}
            </td>
          </tr>
          ${ctaBlock}
          ${pdfCtaBlock}
          <tr>
            <td style="padding:22px 32px;border-top:1px solid ${BRAND.border};background:${BRAND.surface};">
              <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:${BRAND.ink};">PRINT8</p>
              <p style="margin:0 0 4px;font-size:13px;line-height:1.55;color:${BRAND.ink};">
                ${phoneLabel}: <a href="tel:+38974606906" style="color:${BRAND.primary};text-decoration:none;">074 606 906</a>
              </p>
              <p style="margin:0 0 4px;font-size:13px;line-height:1.55;color:${BRAND.ink};">
                <a href="mailto:print8mk@gmail.com" style="color:${BRAND.primary};text-decoration:none;">print8mk@gmail.com</a>
                &nbsp;·&nbsp;
                <a href="mailto:print8mk@hotmail.com" style="color:${BRAND.primary};text-decoration:none;">print8mk@hotmail.com</a>
              </p>
              <p style="margin:0;font-size:13px;line-height:1.55;color:${BRAND.ink};">
                ${webLabel}: <a href="https://www.print8.mk" style="color:${BRAND.primary};text-decoration:none;">www.print8.mk</a>
              </p>
            </td>
          </tr>
          ${
            showUnsubscribeFooter
              ? `<tr>
            <td style="padding:16px 32px 22px;background:${BRAND.surface};">
              <p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:${BRAND.muted};">${escapeHtml(footerNote)}</p>
              <p style="margin:0;font-size:12px;">
                <a href="${escapeHtml(options.unsubscribeUrl ?? '#')}" style="color:${BRAND.primary};">${unsubscribeLabel}</a>
              </p>
            </td>
          </tr>`
              : ''
          }
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export type NewsletterBroadcastInput = {
  /** Custom compose (used when no template, or as MK override) */
  subject: string;
  body: string;
  subjectEn?: string | null;
  bodyEn?: string | null;
  templateId?: string | null;
  headline?: string | null;
  subtitle?: string | null;
  headlineEn?: string | null;
  subtitleEn?: string | null;
  ctaLabel?: string | null;
  ctaLabelEn?: string | null;
  ctaPath?: string | null;
  recipients: {
    subscriberId?: string;
    email: string;
    unsubscribeToken: string;
    locale?: string | null;
  }[];
};

export type NewsletterSendOutcome = {
  email: string;
  subscriberId?: string;
  ok: boolean;
};

function resolveCopyForRecipient(
  input: NewsletterBroadcastInput,
  locale: Locale,
) {
  const template = getNewsletterTemplate(input.templateId);
  const fromTemplate = template ? pickTemplateCopy(template, locale) : null;
  const useEn = locale === 'en';

  const subject = useEn
    ? input.subjectEn?.trim() || fromTemplate?.subject || input.subject
    : input.subject;

  const body = useEn
    ? input.bodyEn?.trim() || fromTemplate?.body || input.body
    : input.body;

  const headline =
    (useEn ? input.headlineEn : input.headline)?.trim() ||
    fromTemplate?.headline ||
    subject;

  const subtitle =
    (useEn ? input.subtitleEn : input.subtitle)?.trim() ||
    fromTemplate?.subtitle ||
    undefined;

  const ctaLabel =
    (useEn ? input.ctaLabelEn : input.ctaLabel)?.trim() ||
    fromTemplate?.ctaLabel ||
    undefined;

  const ctaPath = input.ctaPath?.trim() || fromTemplate?.ctaPath || '/';
  // Support paths with query strings: /products/ready-designs?collection=x
  const [ctaPathname, ctaSearch = ''] = ctaPath.split('?');
  const ctaUrl = `${getCanonicalSiteUrl()}${localePath(locale, ctaPathname || '/')}${
    ctaSearch ? `?${ctaSearch}` : ''
  }`;

  const heroImageUrl = template?.heroImagePath
    ? getNewsletterHostedAssetUrl(template.heroImagePath)
    : undefined;

  const catalogPdf = template?.catalogPdfDownload;
  const pdfDownloadLabel = catalogPdf
    ? useEn
      ? catalogPdf.ctaLabelEn
      : catalogPdf.ctaLabelMk
    : undefined;

  return {
    subject,
    body,
    headline,
    subtitle,
    ctaLabel,
    ctaUrl: ctaLabel ? ctaUrl : undefined,
    pdfDownloadLabel,
    heroImageUrl,
  };
}

const NEWSLETTER_SEND_CONCURRENCY = 5;

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await worker(items[index]);
    }
  }

  const poolSize = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: poolSize }, () => runWorker()));
  return results;
}

export async function sendNewsletterBroadcast(
  input: NewsletterBroadcastInput,
): Promise<{ sent: number; failed: number; outcomes: NewsletterSendOutcome[] }> {
  const brevo = getBrevoClient();
  if (!brevo) {
    throw new Error('BREVO_API_KEY is not configured');
  }

  const templateForSend = getNewsletterTemplate(input.templateId);
  const hideUnsubscribeFooter = Boolean(
    templateForSend?.hideUnsubscribeFooter,
  );

  const outcomes = await mapPool(
    input.recipients,
    NEWSLETTER_SEND_CONCURRENCY,
    async (recipient) => {
      const locale = resolveLocale(recipient.locale);
      const copy = resolveCopyForRecipient(input, locale);
      const unsubscribeUrl = hideUnsubscribeFooter
        ? undefined
        : buildNewsletterUnsubscribeUrl(
            recipient.unsubscribeToken,
            locale,
          );

      const siteOrigin = getCanonicalSiteUrl();
      const pdfDownloadUrl = copy.pdfDownloadLabel
        ? buildNewsletterCatalogPdfDownloadUrl(
            siteOrigin,
            recipient.unsubscribeToken,
          )
        : undefined;

      const html = buildBrandedNewsletterHtml({
        locale,
        headline: copy.headline,
        subtitle: copy.subtitle,
        bodyHtml: toNewsletterHtmlParagraphs(copy.body),
        ctaLabel: copy.ctaLabel,
        ctaUrl: copy.ctaUrl,
        pdfDownloadLabel: copy.pdfDownloadLabel,
        pdfDownloadUrl,
        heroImageUrl: copy.heroImageUrl,
        unsubscribeUrl,
        hideUnsubscribeFooter,
      });

      try {
        const result = await sendTransactionalEmail({
          from: getNewsletterFromAddress(),
          to: recipient.email,
          subject: copy.subject,
          html,
          headers: unsubscribeUrl
            ? {
                'List-Unsubscribe': `<${unsubscribeUrl}>`,
              }
            : undefined,
        });
        return {
          email: recipient.email,
          subscriberId: recipient.subscriberId,
          ok: result.ok,
        };
      } catch (error) {
        console.error('[newsletter] send failed for', recipient.email, error);
        return {
          email: recipient.email,
          subscriberId: recipient.subscriberId,
          ok: false,
        };
      }
    },
  );

  let sent = 0;
  let failed = 0;
  for (const outcome of outcomes) {
    if (outcome.ok) sent += 1;
    else failed += 1;
  }

  return { sent, failed, outcomes };
}
