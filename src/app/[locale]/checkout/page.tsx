import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { buildNoIndexMetadata } from "@/lib/seo/page-metadata";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildNoIndexMetadata(locale as Locale, "/checkout", "checkout");
}

export default async function CheckoutPage() {
  const t = await getTranslations("checkout");

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-6 min-w-0 sm:mb-8">
        <h1 className="text-pretty text-2xl font-bold text-ink-900 sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-pretty text-base text-ink-500 sm:text-lg">
          {t("subtitle")}
        </p>
      </div>
      <CheckoutForm />
    </div>
  );
}
