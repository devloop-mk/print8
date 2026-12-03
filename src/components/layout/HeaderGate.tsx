'use client';

import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { Header } from '@/components/layout/Header';

export function HeaderGate() {
  const pathname = usePathname();
  const hideHeader =
    pathname === '/catalog' || pathname.startsWith('/catalog/');

  useEffect(() => {
    if (hideHeader) {
      document.documentElement.style.setProperty('--site-header-height', '0px');
    }
  }, [hideHeader]);

  if (hideHeader) return null;
  return <Header />;
}