import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ArrowRight, Percent, ShoppingBag, Sparkles } from 'lucide-react';
import { BlackFridayCopyCode } from '@/components/promo/BlackFridayCopyCode';
import {
  BLACK_FRIDAY_COUPON_CODE,
  BLACK_FRIDAY_PERCENT,
} from '@/lib/coupons/store-percent-coupon';
import { productCategoryHref } from '@/lib/products/product-nav';
import { PRODUCT_OFFERING_PATHS } from '@/lib/products/paths';

const categoryTiles = [
  {
    id: 'apparel' as const,
    href: productCategoryHref('apparel'),
    image: '/hoodies/hoodie-charcoal.jpg',
  },
  {
    id: 'drinkware' as const,
    href: productCategoryHref('drinkware'),
    image: '/mugs/mug-milkyblue.jpg',
  },
  {
    id: 'bags' as const,
    href: productCategoryHref('bags'),
    image: '/bags/bag-naturella-natural.jpg',
  },
  {
    id: 'gifts' as const,
    href: productCategoryHref('gifts'),
    image: '/magnets/magnet-ceramic-heart.jpg',
  },
  {
    id: 'designs' as const,
    href: '/designs',
    image: '/t-shirts/unisex/crna-front.jpg',
  },
  {
    id: 'catalog' as const,
    href: '/catalog',
    image: '/mugs/mug-white-classic-v2.jpg',
  },
] as const;

export async function BlackFridayLanding({ promoActive }: { promoActive: boolean }) {
  const t = await getTranslations('blackFridayPage');

  return (
    <div className="bg-[#060606] text-white">
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              'radial-gradient(ellipse 90% 60% at 50% -10%, rgba(255,107,0,0.35), transparent 55%), radial-gradient(ellipse 50% 40% at 100% 50%, rgba(255,193,77,0.12), transparent 50%), linear-gradient(180deg, #141414 0%, #060606 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
          aria-hidden
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#ff8c2a]/40 bg-[#ff8c2a]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffc14d]">
              <Percent className="h-3.5 w-3.5" aria-hidden />
              {t('eyebrow')}
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.75rem,10vw,5.5rem)] font-black leading-[0.92] tracking-tight">
              <span className="block bg-gradient-to-r from-[#ff8c2a] via-[#ff4d00] to-[#ffc14d] bg-clip-text text-transparent">
                BLACK
              </span>
              <span className="mt-1 block text-white">FRIDAY</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {t('heroBody', { percent: BLACK_FRIDAY_PERCENT, code: BLACK_FRIDAY_COUPON_CODE })}
            </p>

            {!promoActive ? (
              <p className="mt-4 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/70">
                {t('inactiveNotice')}
              </p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <BlackFridayCopyCode label={t('copyCode')} copiedLabel={t('copied')} />
              <Link
                href={PRODUCT_OFFERING_PATHS.all}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff6b00] to-[#ff8c2a] px-5 py-3 text-sm font-bold uppercase tracking-wide text-black shadow-lg shadow-orange-500/25 transition hover:from-[#ff7f1a] hover:to-[#ff9a3d]"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden />
                {t('shopNow')}
              </Link>
              <Link
                href={PRODUCT_OFFERING_PATHS.readyDesigns}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-white/25 px-5 py-3 text-sm font-bold uppercase tracking-wide text-white transition hover:border-white/50 hover:bg-white/5"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                {t('seeDesigns')}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#111] shadow-2xl shadow-black/60">
              <Image
                src="/hoodies/hoodie-charcoal.jpg"
                alt=""
                fill
                className="object-cover object-center opacity-90"
                sizes="(max-width: 1024px) 100vw, 480px"
                priority
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"
                aria-hidden
              />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffc14d]">
                  {t('heroBadge')}
                </p>
                <p className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  {t('heroOfferLine', { percent: BLACK_FRIDAY_PERCENT })}
                </p>
              </div>
            </div>
            <div
              className="pointer-events-none absolute -right-4 -top-4 hidden rotate-6 rounded-xl border border-[#ff8c2a]/50 bg-black px-4 py-2 font-mono text-sm font-bold text-[#ffc14d] shadow-lg sm:block"
              aria-hidden
            >
              {BLACK_FRIDAY_COUPON_CODE}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-white/10 bg-[#0a0a0a] py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {t('howTitle')}
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {(['step1', 'step2', 'step3'] as const).map((key, index) => (
              <li
                key={key}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              >
                <span className="text-xs font-bold uppercase tracking-widest text-[#ff8c2a]">
                  {index + 1}
                </span>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{t(key)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {t('categoriesTitle')}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-white/65 sm:text-base">
                {t('categoriesSubtitle')}
              </p>
            </div>
            <Link
              href={PRODUCT_OFFERING_PATHS.all}
              className="link-cta inline-flex shrink-0 items-center gap-1 text-[#ffc14d]"
            >
              {t('allProducts')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {categoryTiles.map((tile) => (
              <li key={tile.id}>
                <Link
                  href={tile.href}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121212] transition hover:-translate-y-0.5 hover:border-[#ff8c2a]/40 hover:shadow-lg hover:shadow-orange-950/40"
                >
                  <div className="relative aspect-[5/4] overflow-hidden bg-[#1a1a1a]">
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      className="object-cover transition duration-500 group-hover:scale-[1.03]"
                      sizes="(max-width: 640px) 50vw, 280px"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"
                      aria-hidden
                    />
                    <span className="absolute bottom-3 left-3 rounded-md bg-[#ff6b00] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">
                      −{BLACK_FRIDAY_PERCENT}%
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 border-t border-white/10 px-4 py-3.5">
                    <span className="text-sm font-semibold text-white">
                      {t(`categories.${tile.id}`)}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#ff8c2a] transition group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-white/10 bg-gradient-to-b from-[#111] to-[#060606] py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('ctaTitle')}</h2>
          <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
            {t('ctaBody', { code: BLACK_FRIDAY_COUPON_CODE })}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold uppercase tracking-wide text-black transition hover:bg-white/90"
            >
              {t('goCheckout')}
            </Link>
            <Link
              href={PRODUCT_OFFERING_PATHS.all}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-white/30 px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition hover:border-white/60"
            >
              {t('shopNow')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}