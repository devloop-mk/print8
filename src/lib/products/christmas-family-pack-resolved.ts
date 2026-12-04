import {
  getChristmasFamilyPackTemplate,
  getChristmasFamilyPackTemplates,
  type ChristmasFamilyPackTemplate,
} from '@/lib/data/christmas-family-pack';
import type { ProductDesignTemplate } from '@/lib/data/catalog';
import { resolveProductDesignTemplate } from '@/lib/products/resolve-product-design-template';

export type ResolvedChristmasFamilyPackDesigns = {
  designs: [ProductDesignTemplate, ProductDesignTemplate, ProductDesignTemplate];
};

export async function resolveChristmasFamilyPackDesigns(
  packId: string,
): Promise<ResolvedChristmasFamilyPackDesigns | null> {
  const pack = getChristmasFamilyPackTemplate(packId);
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

export async function resolveChristmasFamilyPackDesignTemplatesMap(
  packs: ChristmasFamilyPackTemplate[] = getChristmasFamilyPackTemplates(),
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