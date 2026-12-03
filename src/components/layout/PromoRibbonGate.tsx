'use client';

import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { PromoRibbon } from '@/components/layout/PromoRibbon';
import { shouldHidePromoRibbon } from '@/lib/promo/promo-ribbon-visibility';

function clearPromoRibbonHeight() {
  document.documentElement.style.setProperty('--promo-ribbon-height', '0px');
}

export function PromoRibbonGate({ active }: { active: boolean }) {
  const pathname = usePathname();
  const hidden = !active || shouldHidePromoRibbon(pathname);

  useEffect(() => {
    if (hidden) clearPromoRibbonHeight();
  }, [hidden]);

  useEffect(() => () => clearPromoRibbonHeight(), []);

  if (hidden) return null;
  return <PromoRibbon />;
}