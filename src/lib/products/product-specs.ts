import type { ProductType } from '@/lib/data/catalog';

export interface ProductSpec {
  materialKey: string;
  ecoFriendlyKey?: string;
  fitKey: string;
  careKey?: string;
}

const PRODUCT_SPECS: Partial<Record<ProductType, ProductSpec>> = {
  't-shirt': {
    materialKey: 'cotton100',
    fitKey: 'regularFit',
    careKey: 'machineWash30',
  },
  hoodie: {
    materialKey: 'tripleYarnFleece320',
    fitKey: 'standardSizes',
    careKey: 'machineWash30',
  },
  bodysuit: {
    materialKey: 'organicCotton',
    fitKey: 'babyFit',
    careKey: 'machineWash30',
  },
  cap: {
    materialKey: 'cottonTwil',
    fitKey: 'adjustableFit',
  },
  bag: {
    materialKey: 'cottonCanvas',
    fitKey: 'oneSize',
  },
  mug: {
    materialKey: 'ceramic',
    ecoFriendlyKey: 'dishwasherSafe',
    fitKey: 'standardMug',
  },
  cup: {
    materialKey: 'ceramic',
    ecoFriendlyKey: 'dishwasherSafe',
    fitKey: 'standardCup',
  },
  thermos: {
    materialKey: 'stainlessSteel',
    ecoFriendlyKey: 'bpaFree',
    fitKey: 'standardThermos',
  },
};

export function getProductSpecs(type: ProductType): ProductSpec | null {
  return PRODUCT_SPECS[type] ?? null;
}
