import { z } from 'zod';

const itemSchema = z.object({
  id: z.string().min(1),
  catalogProductId: z.string().nullable().optional(),
  title: z.string(),
  quantity: z.number().int().min(1, 'Количината мора да е најмалку 1'),
  size: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  printPosition: z.string().nullable().optional(),
  printDimensions: z.string().nullable().optional(),
  unitPriceMkd: z.number().min(0).nullable().optional(),
  designInstructions: z.string().nullable().optional(),
  designNotRequired: z.boolean().optional(),
  itemNotes: z.string().nullable().optional(),
});

const baseOrderSchema = z.object({
  customerId: z.string().nullable().optional(),
  customerName: z.string(),
  customerPhone: z.string().nullable().optional(),
  phoneNotRequired: z.boolean().optional(),
  instagramUsername: z.string().nullable().optional(),
  orderSource: z
    .enum(['instagram', 'facebook', 'phone', 'whatsapp', 'walk_in', 'other'])
    .nullable()
    .optional(),
  deliveryMethod: z.enum(['pickup', 'cargo']),
  deliveryAddress: z
    .object({
      city: z.string().optional(),
      address: z.string().optional(),
      notes: z.string().optional(),
    })
    .nullable()
    .optional(),
  deliveryCostMkd: z.number().min(0).nullable().optional(),
  discountMkd: z.number().min(0).nullable().optional(),
  priority: z.enum(['normal', 'urgent']).optional(),
  deadlineAt: z.string().nullable().optional(),
  paymentMethod: z.enum(['cash', 'card', 'bank', 'other']).nullable().optional(),
  paymentStatus: z.enum(['unpaid', 'partial', 'paid', 'refunded']).optional(),
  internalNotes: z.string().nullable().optional(),
  manualSerial: z.string().max(32, 'Максимум 32 знаци').nullable().optional(),
  items: z.array(itemSchema).min(1, 'Додадете барем еден производ'),
  pendingAttachments: z
    .array(
      z.object({
        uploadedFileId: z.string().min(1),
        kind: z
          .enum(['customer_reference', 'design_source', 'finished_artwork', 'other'])
          .optional(),
        itemId: z.string().nullable().optional(),
        label: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

/** Loose rules — incomplete drafts allowed. */
export const internalOrderDraftSchema = baseOrderSchema;

/** Full rules when confirming an order. */
export const internalOrderSubmitSchema = baseOrderSchema.superRefine((data, ctx) => {
  const name = data.customerName.trim();
  if (name.length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Внесете име и презиме на клиентот (најмалку 2 знаци).',
      path: ['customerName'],
    });
  }

  if (!data.phoneNotRequired) {
    const phoneDigits = (data.customerPhone ?? '').replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Внесете телефон со најмалку 8 цифри, или штиклирајте „Без телефон“.',
        path: ['customerPhone'],
      });
    }
  }

  if (data.deliveryMethod === 'cargo') {
    const address = data.deliveryAddress?.address?.trim() ?? '';
    const city = data.deliveryAddress?.city?.trim() ?? '';
    if (address.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'За карго внесете адреса за испорака.',
        path: ['deliveryAddress', 'address'],
      });
    }
    if (city.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Внесете град за карго испорака.',
        path: ['deliveryAddress', 'city'],
      });
    }
  }

  let validItemCount = 0;
  data.items.forEach((item, index) => {
    const title = item.title.trim();
    if (!title) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Внесете назив на производот.',
        path: ['items', index, 'title'],
      });
    } else {
      validItemCount += 1;
    }

    if (item.unitPriceMkd == null || Number.isNaN(item.unitPriceMkd) || item.unitPriceMkd <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Внесете цена поголема од 0 ден.',
        path: ['items', index, 'unitPriceMkd'],
      });
    }
  });

  if (validItemCount === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Пополнете барем еден производ со назив и цена.',
      path: ['items'],
    });
  }
});

/** @deprecated use draft/submit schemas */
export const internalOrderPayloadSchema = internalOrderSubmitSchema;

export type InternalOrderPayloadInput = z.infer<typeof baseOrderSchema>;

export function zodFieldsToRecord(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_form';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function formatApiValidationError(body: unknown): {
  summary: string;
  fields: Record<string, string>;
} {
  if (!body || typeof body !== 'object') {
    return { summary: 'Неуспешно зачувување.', fields: {} };
  }

  const record = body as { error?: unknown; fields?: Record<string, string> };

  if (record.fields && typeof record.fields === 'object') {
    return {
      summary:
        typeof record.error === 'string'
          ? record.error
          : 'Поправете ги означените полиња.',
      fields: record.fields,
    };
  }

  if (typeof record.error === 'string') {
    return { summary: record.error, fields: {} };
  }

  if (record.error && typeof record.error === 'object') {
    const flat = record.error as Record<string, string[]>;
    const fields: Record<string, string> = {};
    for (const [key, messages] of Object.entries(flat)) {
      if (messages?.[0]) fields[key] = messages[0];
    }
    return {
      summary: 'Поправете ги означените полиња.',
      fields,
    };
  }

  return { summary: 'Поправете ги означените полиња.', fields: {} };
}