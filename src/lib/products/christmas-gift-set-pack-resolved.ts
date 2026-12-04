import {
  getChristmasGiftSetPackTemplate,
  getChristmasGiftSetPackTemplates,
  type ChristmasGiftSetPackTemplate,
} from '@/lib/data/christmas-gift-set-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { resolveProductDesignTemplate } from '@/lib/products/resolve-product-design-template';

export type ResolvedChristmasGiftSetPackDesigns = {
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
};

export async function resolveChristmasGiftSetPackDesigns(
  packId: string,
): Promise<ResolvedChristmasGiftSetPackDesigns | null> {
  const pack = getChristmasGiftSetPackTemplate(packId);
  if (!pack) return null;

  const merged = await Promise.all(
    pack.members.map((member) => resolveProductDesignTemplate(member.designId)),
  );

  const designs = pack.members.map((member, index) => {
    const mergedDesign = merged[index];
    if (mergedDesign) return mergedDesign;
    throw new Error(`Missing design template ${member.designId}`);
  }) as [
    ProductDesignTemplate,
    ProductDesignTemplate,
    ProductDesignTemplate,
  ];

  return { designs };
}

export async function resolveChristmasGiftSetPackDesignTemplatesMap(
  packs: ChristmasGiftSetPackTemplate[] = getChristmasGiftSetPackTemplates(),
): Promise<Record<string, ProductDesignTemplate>> {
  const designIds = [
    ...new Set(packs.flatMap((pack) => pack.members.map((m) => m.designId))),
  ];

  const templates: Record<string, ProductDesignTemplate> = {};

  await Promise.all(
    designIds.map(async (id) => {
      const template = await resolveProductDesignTemplate(id);
      if (template) templates[id] = template;
    }),
  );

  return templates;
}