import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { inter, spaceGrotesk } from "@/lib/site-fonts";
import { routing, type Locale } from "@/i18n/routing";
import { HeaderGate } from "@/components/layout/HeaderGate";
import { PromoRibbonGate } from "@/components/layout/PromoRibbonGate";
import { getBlackFridayPromoActive } from "@/lib/promo/black-friday";
import { FooterGate } from "@/components/layout/FooterGate";
import { ProductVisibilityProvider } from "@/components/layout/ProductVisibilityProvider";
import { getVisibleProductTypes } from "@/lib/cms/product-visibility";
import { CartProvider } from "@/components/cart/CartProvider";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { OngoingDesignsProvider } from "@/components/drafts/OngoingDesignsProvider";
import { SiteAnalytics } from "@/components/analytics/SiteAnalytics";
import { CookieConsent } from "@/components/legal/CookieConsent";
import { SpinWheelPromoPopupLazy } from "@/components/rewards/SpinWheelPromoPopupLazy";
import { HolidayWorkshopLazy } from "@/components/holiday/HolidayWorkshopLazy";
import { NewYearScratchLazy } from "@/components/scratch/NewYearScratchLazy";
import { NavigationProgress } from "@/components/navigation/NavigationProgress";
import { ScrollToTop } from "@/components/navigation/ScrollToTop";
import { PageTransition } from "@/components/motion/PageTransition";
import { buildPageMetadata } from "@/lib/seo/metadata";
import "@/app/globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return buildPageMetadata({
    locale: locale as Locale,
    title: t("title"),
    description: t("description"),
    // No `image` override here — this is the root, site-wide metadata that
    // every page inherits unless it sets its own. `buildPageMetadata` falls
    // back to the static, professionally generated `/og/default.jpg`.
  });
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "mk" | "en")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const visibleProductTypes = await getVisibleProductTypes();
  const blackFridayPromoActive = await getBlackFridayPromoActive();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} flex min-h-dvh min-w-0 flex-col font-sans antialiased`}
        suppressHydrationWarning
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ProductVisibilityProvider visibleProductTypes={visibleProductTypes}>
          <CartProvider>
            <AuthProvider>
            <OngoingDesignsProvider>
            <ScrollToTop />
            <NavigationProgress />
            <SiteAnalytics />
            <CookieConsent />
            <SpinWheelPromoPopupLazy />
            <HolidayWorkshopLazy />
            <NewYearScratchLazy />
            <PromoRibbonGate active={blackFridayPromoActive} />
            <HeaderGate />
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">
              <PageTransition>{children}</PageTransition>
            </main>
            <FooterGate />
            </OngoingDesignsProvider>
            </AuthProvider>
          </CartProvider>
          </ProductVisibilityProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
