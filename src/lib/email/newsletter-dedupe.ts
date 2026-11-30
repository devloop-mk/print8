import { createHash } from 'node:crypto';

/**
 * Stable campaign key so repeat sends can skip subscribers who already got this
 * exact template or custom message (subject + MK body).
 */
export function buildNewsletterDedupeKey(input: {
  templateId?: string | null;
  subject: string;
  body: string;
}): string {
  const template = input.templateId?.trim();
  if (template) return `template:${template}`;

  const norm = `${input.subject.trim().toLowerCase()}\n${input.body.trim()}`;
  const hash = createHash('sha256').update(norm, 'utf8').digest('hex').slice(0, 32);
  return `custom:${hash}`;
}

/** Client-safe key when a admin template is selected (matches server prefix). */
export function buildNewsletterDedupeKeyFromTemplateId(
  templateId: string,
): string {
  return `template:${templateId.trim()}`;
}