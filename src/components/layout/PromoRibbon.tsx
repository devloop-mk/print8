'use client';



import { useEffect, useRef } from 'react';

import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';

import {

  BLACK_FRIDAY_COUPON_CODE,

  BLACK_FRIDAY_LANDING_PATH,

} from '@/lib/coupons/store-percent-coupon';



function syncPromoRibbonHeight(el: HTMLElement | null) {

  if (!el) {

    document.documentElement.style.setProperty('--promo-ribbon-height', '0px');

    return;

  }

  document.documentElement.style.setProperty(

    '--promo-ribbon-height',

    `${el.offsetHeight}px`,

  );

}



export function PromoRibbon() {

  const t = useTranslations('promoRibbon');

  const rootRef = useRef<HTMLAnchorElement>(null);



  useEffect(() => {

    const el = rootRef.current;

    if (!el) return;



    syncPromoRibbonHeight(el);

    const ro = new ResizeObserver(() => syncPromoRibbonHeight(el));

    ro.observe(el);

    return () => {

      ro.disconnect();

      syncPromoRibbonHeight(null);

    };

  }, []);



  return (

    <Link

      ref={rootRef}

      href={BLACK_FRIDAY_LANDING_PATH}

      className="group sticky top-0 z-[60] block w-full border-b border-black/20 bg-[#111] text-white shadow-md transition hover:bg-[#161616]"

      role="region"

      aria-label={t('ariaLabel')}

    >

      {/* Mobile: compact marquee */}

      <div className="flex items-center gap-2 px-2 py-1.5 sm:hidden">

        <div className="relative min-w-0 flex-1 overflow-hidden">

          <div className="promo-ribbon-track gap-6 whitespace-nowrap text-[11px] font-medium text-white/90">

            <span className="inline-flex items-center gap-2 pr-6">

              <span className="font-bold uppercase tracking-wide text-[#f5c518]">

                {t('kicker')}

              </span>

              {t('messageShort')}

            </span>

            <span className="inline-flex items-center gap-2 pr-6" aria-hidden>

              <span className="font-bold uppercase tracking-wide text-[#f5c518]">

                {t('kicker')}

              </span>

              {t('messageShort')}

            </span>

          </div>

        </div>

        <span className="shrink-0 rounded bg-[#f5c518] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">

          {BLACK_FRIDAY_COUPON_CODE}

        </span>

      </div>



      {/* Desktop */}

      <div className="mx-auto hidden max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-sm sm:flex">

        <span className="font-semibold tracking-wide text-[#f5c518]">{t('kicker')}</span>

        <span className="text-white/90 group-hover:text-white">{t('message')}</span>

        <span className="rounded-md bg-[#f5c518] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-black">

          {BLACK_FRIDAY_COUPON_CODE}

        </span>

        <span className="text-xs font-semibold uppercase tracking-wide text-[#ffc14d]">

          {t('learnMore')} →

        </span>

      </div>

    </Link>

  );

}
