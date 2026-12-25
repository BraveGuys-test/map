import {useState, type ReactNode} from 'react';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Database,
  FileText,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import {getLocalizedText} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';
import {PRIMARY_NAV_ITEMS} from '@/lib/navigation';
import {useAppStore} from '@/store/useAppStore';
import type {NavRouteKey} from '@/types/app';

const NAV_ICONS: Readonly<Record<NavRouteKey, ReactNode>> = {
  dashboard: <LayoutDashboard className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  explore: <Map className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  businesses: <Building2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  marketAnalysis: <BarChart3 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  reports: <FileText className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  dataSources: <Database className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
  settings: <Settings className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />,
};

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({children}: AppShellProps) {
  const {dict, locale} = useI18n();
  const location = useLocation();
  const country = useAppStore((state) => state.getActiveCountry());
  const theme = useAppStore((state) => state.theme);
  const setLocale = useAppStore((state) => state.setLocale);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isDarkActive =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  const currentNavItem = PRIMARY_NAV_ITEMS.find((item) => item.path === location.pathname);
  const currentBreadcrumbLabel = currentNavItem
    ? dict.nav[currentNavItem.labelKey]
    : dict.errors.notFoundTitle;

  const countryName = getLocalizedText(country.name, locale);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile backdrop */}
      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      {/* Sidebar (start-anchored: right in RTL, left in LTR) */}
      <aside
        aria-label={dict.nav.primaryNavigation}
        className={`fixed inset-y-0 start-0 z-50 flex w-64 shrink-0 flex-col border-e border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900 ${
          mobileNavOpen
            ? 'translate-x-0'
            : locale === 'fa-IR'
              ? 'translate-x-full'
              : '-translate-x-full'
        }`}
      >
        {/* Brand row */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <Link
            to="/"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-cyan-800 dark:text-sky-400"
            >
              <rect
                x="2.5"
                y="2.5"
                width="19"
                height="19"
                rx="4"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M7 15.5L10.5 11.5L13.5 14L17 8.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="8.5" r="1.5" fill="currentColor" />
            </svg>
            <span
              dir="ltr"
              className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              {dict.brand.wordmark}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label={dict.nav.closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <ul className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setMobileNavOpen(false)}
                  className={({isActive}) =>
                    `flex min-h-[44px] items-center gap-3 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 lg:min-h-[40px] ${
                      isActive
                        ? 'bg-cyan-50 text-cyan-900 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`
                  }
                >
                  {NAV_ICONS[item.key]}
                  <span>{dict.nav[item.labelKey]}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Quiet country context footer in sidebar */}
        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p className="font-medium text-slate-700 dark:text-slate-200">
            {countryName}
            <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span dir="ltr" className="inline-block font-mono">
              {country.code}
            </span>
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            <span dir="ltr" className="inline-block">
              {country.timeZone}
            </span>
          </p>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={dict.nav.openMenu}
              aria-expanded={mobileNavOpen}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
                {dict.brand.wordmark}
              </span>
              <span
                aria-hidden="true"
                className="hidden text-slate-300 sm:inline dark:text-slate-600"
              >
                /
              </span>
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {currentBreadcrumbLabel}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Language segmented switch */}
            <div
              role="group"
              aria-label={dict.controls.languageLabel}
              className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => setLocale('fa-IR')}
                aria-pressed={locale === 'fa-IR'}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-700 ${
                  locale === 'fa-IR'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {dict.controls.switchToPersian}
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-700 ${
                  locale === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {dict.controls.switchToEnglish}
              </button>
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDarkActive ? dict.controls.switchToLight : dict.controls.switchToDark}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDarkActive ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>

        {/* Quiet footer */}
        <footer className="border-t border-slate-200 px-4 py-5 text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-slate-800 dark:text-slate-400">
          <p className="mx-auto max-w-6xl">{dict.footer.note}</p>
        </footer>
      </div>
    </div>
  );
}
