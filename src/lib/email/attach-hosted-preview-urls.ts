import { getCanonicalSiteUrl } from '@/lib/seo/site';
import { resolveAssetUrl } from '@/lib/storage/asset-url';
import {
  putEmailPreviewObject,
} from '@/lib/storage/object-storage';
import { signEmailPreviewUrl } from '@/lib/email/email-preview-sign';
import type { OrderPreviewEmbed } from '@/lib/email/order-email-types';

function mimeTypeFromFilename(filename: string, fallback: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  return fallback;
}

function isPrivateUploadPreviewSrc(src: string): boolean {
  return (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.includes('/api/files/')
  );
}

function resolveRemotePreviewSrc(src: string): string | null {
  if (!src || isPrivateUploadPreviewSrc(src)) return null;

  if (src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }

  const resolved = resolveAssetUrl(src);
  if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
    return resolved;
  }

  if (resolved.startsWith('/')) {
    return `${getCanonicalSiteUrl()}${resolved}`;
  }

  return null;
}

async function fetchPreviewBuffer(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) return null;
    const mime = response.headers.get('content-type') ?? '';
    if (!mime.startsWith('image/')) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}

export async function attachHostedPreviewUrls(
  orderNumber: string,
  embeds: OrderPreviewEmbed[],
): Promise<OrderPreviewEmbed[]> {
  const results: OrderPreviewEmbed[] = [];

  for (const embed of embeds) {
    try {
      if (embed.imageUrl && embed.content.length > 0) {
        results.push(embed);
        continue;
      }

      let content = embed.content;
      let contentType = embed.contentType;

      if (content.length === 0 && embed.imageUrl) {
        const fetched = await fetchPreviewBuffer(embed.imageUrl);
        if (fetched) {
          content = fetched;
          if (!contentType.startsWith('image/')) {
            contentType = mimeTypeFromFilename(embed.filename, 'image/png');
          }
        }
      }

      if (content.length === 0) {
        const remote = resolveRemotePreviewSrc(embed.sourceSrc ?? '');
        if (remote) {
          const fetched = await fetchPreviewBuffer(remote);
          if (fetched) {
            content = fetched;
            if (!contentType.startsWith('image/')) {
              contentType = mimeTypeFromFilename(embed.filename, 'image/png');
            }
          } else {
            results.push({ ...embed, imageUrl: remote });
            continue;
          }
        } else {
          results.push(embed);
          continue;
        }
      }

      await putEmailPreviewObject(
        orderNumber,
        embed.filename,
        content,
        contentType,
      );

      const sig = signEmailPreviewUrl(orderNumber, embed.filename);
      const imageUrl = `${getCanonicalSiteUrl()}/api/email/previews/${encodeURIComponent(orderNumber)}/${encodeURIComponent(embed.filename)}?sig=${sig}`;
      results.push({
        ...embed,
        content,
        contentType,
        imageUrl,
      });
    } catch (error) {
      console.error('[email] preview upload failed:', embed.filename, error);
      results.push(embed);
    }
  }

  return results;
}
