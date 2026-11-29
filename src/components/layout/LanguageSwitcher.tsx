'use client';

import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { localeConfig } from '@/i18n/locale-config';
import { LocaleFlag } from '@/components/ui/LocaleFlag';
import { cn } from '@/lib/utils';

type LanguageSwitcherProps = {
  variant?: 'dropdown' | 'list';
  /** Dropdown trigger and menu show flags only (mk / en). */
  flagsOnly?: boolean;
  onLocaleChange?: () => void;
  className?: string;
};

type LanguageSwitcherUIProps = LanguageSwitcherProps & {
  localeHref: string;
};

function LanguageSwitcherUI({
  variant = 'dropdown',
  flagsOnly = false,
  onLocaleChange,
  className,
  localeHref,
}: LanguageSwitcherUIProps) {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const current = localeConfig[locale];

  useEffect(() => {
    if (variant !== 'dropdown' || !open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, variant]);

  if (variant === 'list') {
    return (
      <ul className={cn('space-y-1', className)} aria-label={t('language')}>
        {routing.locales.map((loc) => {
          const selected = loc === locale;

          return (
            <li key={loc}>
              <Link
                href={localeHref}
                locale={loc}
                onClick={onLocaleChange}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition',
                  selected
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-700 hover:bg-ink-50',
                )}
              >
                <LocaleFlag locale={loc} />
                <span className="flex-1">{t(`languages.${loc}`)}</span>
                {selected ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={t('language')}
        className={cn(
          'flex items-center rounded-lg text-ink-600 transition hover:bg-ink-50',
          flagsOnly ? 'gap-0.5 px-1.5 py-1.5' : 'gap-1.5 px-2.5 py-2 text-sm font-medium sm:px-3',
        )}
      >
        <LocaleFlag locale={locale} className={flagsOnly ? 'h-3.5 w-5' : undefined} />
        {flagsOnly ? null : <span>{current.shortLabel}</span>}
        <ChevronDown
          className={cn(
            'shrink-0 transition',
            flagsOnly ? 'h-3.5 w-3.5' : 'h-4 w-4',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={t('language')}
          className={cn(
            'absolute right-0 z-50 mt-1 overflow-hidden rounded-lg border border-ink-200 bg-white py-1 shadow-lg',
            flagsOnly ? 'min-w-0' : 'min-w-[11rem]',
          )}
        >
          {routing.locales.map((loc) => {
            const selected = loc === locale;

            return (
              <li key={loc} role="option" aria-selected={selected}>
                <Link
                  href={localeHref}
                  locale={loc}
                  title={t(`languages.${loc}`)}
                  aria-label={t(`languages.${loc}`)}
                  onClick={() => {
                    setOpen(false);
                    onLocaleChange?.();
                  }}
                  className={cn(
                    'flex items-center transition hover:bg-ink-50',
                    flagsOnly
                      ? 'justify-center gap-1 px-2.5 py-2'
                      : 'gap-2.5 px-3 py-2.5 text-sm',
                    selected && 'bg-brand-50 text-brand-700',
                  )}
                >
                  <LocaleFlag locale={loc} className={flagsOnly ? 'h-3.5 w-5' : undefined} />
                  {flagsOnly ? null : (
                    <span className="flex-1 font-medium">{t(`languages.${loc}`)}</span>
                  )}
                  {flagsOnly ? (
                    selected ? (
                      <Check className="h-3 w-3 shrink-0 text-brand-600" aria-hidden />
                    ) : null
                  ) : selected ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function LanguageSwitcherPathnameOnly(props: LanguageSwitcherProps) {
  const pathname = usePathname();
  return <LanguageSwitcherUI {...props} localeHref={pathname} />;
}

function LanguageSwitcherWithSearch(props: LanguageSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const localeHref = query ? `${pathname}?${query}` : pathname;
  return <LanguageSwitcherUI {...props} localeHref={localeHref} />;
}

export function LanguageSwitcher(props: LanguageSwitcherProps) {
  return (
    <Suspense fallback={<LanguageSwitcherPathnameOnly {...props} />}>
      <LanguageSwitcherWithSearch {...props} />
    </Suspense>
  );
}