"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/cart/CartProvider";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { ProductsNavDropdown } from "@/components/layout/ProductsNavDropdown";
import { DesignsNavDropdown } from "@/components/layout/DesignsNavDropdown";
import { HelpNavDropdown } from "@/components/layout/HelpNavDropdown";
import { OngoingDesignsNav } from "@/components/drafts/OngoingDesignsNav";
import { GlobalSearchButton } from "@/components/search/GlobalSearchButton";
import { Logo } from "@/components/brand/Logo";
import { Menu, ShoppingCart, User } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { useOptionalAuth } from "@/components/auth/AuthProvider";

const GlobalSearch = dynamic(
  () =>
    import("@/components/search/GlobalSearch").then((mod) => mod.GlobalSearch),
  { ssr: false },
);

const navItems = [
  { href: "/", key: "home" },
  { href: "/services", key: "services" },
  { href: "/products", key: "products" },
  { href: "/designs", key: "designs" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "help" },
] as const;

export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { itemCount } = useCart();
  const auth = useOptionalAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const node = headerRef.current;
    if (!node) return;

    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty(
        '--site-header-height',
        `${node.offsetHeight}px`,
      );
    };

    syncHeaderHeight();
    const observer = new ResizeObserver(syncHeaderHeight);
    observer.observe(node);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--site-header-height');
    };
  }, []);

  function openMenu() {
    setMenuMounted(true);
    window.requestAnimationFrame(() => setMobileOpen(true));
  }

  function closeMenu() {
    setMobileOpen(false);
  }

  useEffect(() => {
    closeMenu();
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) return;
    const timer = window.setTimeout(() => setMenuMounted(false), 300);
    return () => window.clearTimeout(timer);
  }, [mobileOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-[var(--promo-ribbon-height,0px)] z-50 border-b-2 border-ink-200 bg-white"
      >
        <div
          className="hidden h-1 w-full bg-gradient-to-r from-brand-500 via-brand-700 to-ink-900 xl:block"
          aria-hidden
        />
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 md:py-3.5 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center">
            <Logo priority className="h-7 md:h-9 xl:h-10" />
          </Link>

          <nav className="hidden min-w-0 flex-1 items-stretch justify-center gap-1 px-2 xl:flex 2xl:gap-1.5 2xl:px-4">
            {navItems.map((item) => {
              if (item.key === "products") {
                return <ProductsNavDropdown key={item.key} />;
              }

              if (item.key === "designs") {
                return <DesignsNavDropdown key={item.key} />;
              }

              if (item.key === "help") {
                return <HelpNavDropdown key={item.key} />;
              }

              const active = pathname === item.href;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-lg border-x border-transparent px-2 py-2.5 text-[13px] font-semibold uppercase tracking-wide transition xl:px-2.5 xl:text-sm 2xl:px-3",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                  )}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <GlobalSearchButton onClick={() => setSearchOpen(true)} />

            <div className="hidden xl:block">
              <LanguageSwitcher />
            </div>

            <OngoingDesignsNav />

            <Link
              href={auth?.customer ? "/account" : "/account/login"}
              className="relative rounded-lg border-2 border-transparent p-2 text-ink-600 transition hover:border-ink-200 hover:bg-ink-50"
              aria-label={t("account")}
            >
              <User className="h-5 w-5" />
              {auth?.customer && auth.customer.pointsBalance > 0 ? (
                <span
                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-600"
                  aria-hidden
                />
              ) : null}
            </Link>

            <Link
              href="/cart"
              className="relative rounded-lg border-2 border-transparent p-2 text-ink-600 transition hover:border-ink-200 hover:bg-ink-50"
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-md border border-brand-800 bg-brand-600 px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              className="rounded-lg border-2 border-transparent p-2 text-ink-600 transition hover:border-ink-200 hover:bg-ink-50 xl:hidden"
              onClick={openMenu}
              aria-label={t('openMenu')}
              aria-expanded={mobileOpen}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {menuMounted ? (
        <MobileNav
          open={mobileOpen}
          onClose={closeMenu}
          onOpenSearch={() => {
            closeMenu();
            setSearchOpen(true);
          }}
        />
      ) : null}

      {searchOpen ? (
        <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      ) : null}
    </>
  );
}
