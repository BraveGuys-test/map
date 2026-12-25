import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpLeft, ArrowUpRight} from 'lucide-react';
import {computeCoverageAnalysis} from '@packages/analytics-engine/src/index';
import {
  DataIntegrityStatus,
  formatDisplayDate,
  formatNumberForLocale,
  getIntegrityStatusLabel,
  getLocalizedText,
} from '@packages/shared/src/index';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';
import {PHASE_ZERO_READINESS} from '@/modules/dashboard/readiness';
import {getPhaseZeroOverview} from '@/services/foundationService';
import {useDataStore} from '@/store/useDataStore';

const REFERENCE_ISO_DATE = new Date().toISOString();

const INTEGRITY_ORDER: readonly DataIntegrityStatus[] = [
  DataIntegrityStatus.FOUND,
  DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA,
  DataIntegrityStatus.INSUFFICIENT_DATA,
  DataIntegrityStatus.SOURCE_UNAVAILABLE,
];

export function DashboardPage() {
  const {dict, locale, isRtl} = useI18n();
  const {country, categoryGroups} = getPhaseZeroOverview();
  const datasets = useDataStore((state) => state.datasets);
  const nationalStats = useDataStore((state) => state.nationalStats);
  const records = useMemo(() => datasets.flatMap((d) => d.records), [datasets]);
  const coverage = useMemo(() => computeCoverageAnalysis(records), [records]);
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const formattedDisplayDate = formatDisplayDate(REFERENCE_ISO_DATE, {
    locale,
    timeZone: country.timeZone,
    calendar: locale === 'fa-IR' ? country.displayCalendar : 'gregorian',
  });

  const adminHierarchyText = country.administrativeLevels
    .map((level) => getLocalizedText(level.name, locale))
    .join(isRtl ? ' ← ' : ' → ');

  const hasData = coverage.payload !== null;
  const datasetStatusCode = hasData
    ? DataIntegrityStatus.FOUND
    : DataIntegrityStatus.SOURCE_UNAVAILABLE;

  const honestStatusSlots = [
    {
      label: dict.dashboard.loadedBusinessRecords,
      value: hasData
        ? formatNumberForLocale(coverage.payload!.totalRecords, locale)
        : '—',
      note: hasData
        ? `${formatNumberForLocale(datasets.length, locale)} ${
            locale === 'fa-IR' ? 'مجموعه‌داده' : 'dataset(s)'
          }`
        : dict.dashboard.statusNotConnected,
    },
    {
      label: dict.dashboard.geographicCoverage,
      value: hasData
        ? `${formatNumberForLocale(coverage.payload!.coordinateRate, locale)}%`
        : '—',
      note: hasData
        ? locale === 'fa-IR'
          ? 'دارای مختصات جغرافیایی'
          : 'With coordinates'
        : dict.dashboard.statusNotConnected,
    },
    {
      label: locale === 'fa-IR' ? 'منابع متمایز' : 'Unique Sources',
      value: hasData
        ? formatNumberForLocale(coverage.payload!.uniqueSourceCount, locale)
        : '—',
      note: hasData
        ? locale === 'fa-IR'
          ? 'با ثبت منشأ و مجوز'
          : 'With provenance'
        : dict.dashboard.statusNotConnected,
    },
    {
      label: dict.dashboard.datasetFreshness,
      value: hasData && coverage.payload!.latestRetrievedIso
        ? formatDisplayDate(coverage.payload!.latestRetrievedIso, {
            locale,
            timeZone: country.timeZone,
          })
        : '—',
      note: hasData
        ? locale === 'fa-IR'
          ? 'آخرین زمان بازیابی'
          : 'Latest retrieval'
        : dict.dashboard.statusNotConnected,
    },
  ];

  const countrySpecs = [
    {
      label: dict.dashboard.countryLabel,
      value: getLocalizedText(country.name, locale),
      mono: false,
    },
    {
      label: dict.dashboard.countryCodeLabel,
      value: country.code,
      mono: true,
    },
    {
      label: dict.dashboard.localeLabel,
      value: `${country.defaultLocale} / ${country.secondaryLocale}`,
      mono: true,
    },
    {
      label: dict.dashboard.directionLabel,
      value: `${country.localeDirections['fa-IR'].toUpperCase()} / ${country.localeDirections.en.toUpperCase()}`,
      mono: true,
    },
    {
      label: dict.dashboard.timeZoneLabel,
      value: country.timeZone,
      mono: true,
    },
    {
      label: dict.dashboard.displayCalendarLabel,
      value:
        locale === 'fa-IR' ? 'شمسی (Persian / Jalali)' : 'Jalali (display) · Gregorian (en)',
      mono: false,
    },
    {
      label: dict.dashboard.currentReferenceDate,
      value: formattedDisplayDate,
      mono: false,
    },
    {
      label: dict.dashboard.internalIsoLabel,
      value: REFERENCE_ISO_DATE,
      mono: true,
    },
  ];

  return (
    <div className="space-y-10">
      <PageHeader
        title={dict.dashboard.title}
        description={
          locale === 'fa-IR'
            ? 'نمای کلی پلتفرم هوش جغرافیایی و بازار ایران، وضعیت واقعی داده‌های واردشده و ماژول‌های پیاده‌سازی‌شده.'
            : 'Overview of MAPINTEL IR, real loaded dataset metrics, country configuration, and module implementation status.'
        }
        action={
          <Link
            to="/data-sources"
            className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {hasData
              ? dict.controls.viewDataSources
              : locale === 'fa-IR'
                ? 'ورود مجموعه‌داده'
                : 'Import Dataset'}
          </Link>
        }
      />

      {/* Real dataset reality band — zero fabricated metrics */}
      <section aria-labelledby="dataset-status-heading" className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="dataset-status-heading"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {dict.dashboard.datasetStatusHeading}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasData
              ? getLocalizedText(coverage.summary, locale)
              : dict.dashboard.noDatasetLoaded}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span dir="ltr" className="font-mono">
              {datasetStatusCode}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
          {honestStatusSlots.map((slot) => (
            <div key={slot.label} className="bg-white px-5 py-5 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{slot.label}</p>
              <p
                className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                  hasData
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {slot.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{slot.note}</p>
            </div>
          ))}
        </div>

        {!hasData ? (
          <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
            {locale === 'fa-IR'
              ? 'تا زمانی که فایل CSV، JSON یا GeoJSON توسط شما وارد نشود، هیچ آمار، امتیاز یا رکورد ساختگی نمایش داده نمی‌شود.'
              : 'Until you import a CSV, JSON, or GeoJSON dataset, no metrics, scores, or placeholder records are fabricated.'}
          </p>
        ) : null}

        {nationalStats ? (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-1 border-b border-slate-200 pb-3 sm:flex-row sm:items-baseline sm:justify-between dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {locale === 'fa-IR'
                  ? 'سرشماری کل نقاط واقعی OpenStreetMap ایران (اسنپ‌شات آذر ۱۴۰۵)'
                  : 'Full National OpenStreetMap Census — Iran (Dec 2026 Snapshot)'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatNumberForLocale(nationalStats.namedFeatureTotal, locale)}{' '}
                {locale === 'fa-IR' ? 'نقطه نام‌دار در ۳۱ استان' : 'named POIs across 31 provinces'}
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                <span dir="ltr" className="font-mono">ODbL 1.0</span>
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(nationalStats.byCategory)
                .slice(0, 5)
                .map(([catId, count]) => {
                  const group = categoryGroups.find((g) => g.id === catId);
                  return (
                    <div key={catId}>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {group ? getLocalizedText(group.name, locale) : catId}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatNumberForLocale(count, locale)}
                      </p>
                    </div>
                  );
                })}
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
              {locale === 'fa-IR'
                ? 'منبع: © OpenStreetMap contributors از طریق HOTOSM / HDX (۲۰۲۶-۱۲-۰۲). جدول بالا شمارش کل فایل خام است؛ در مرورگر نمونه طبقه‌بندی‌شده تعاملی بارگذاری می‌شود.'
                : 'Source: © OpenStreetMap contributors via HOTOSM / HDX (2026-12-02). Totals reflect the full raw extract; the browser loads a stratified interactive sample for fast exploration.'}
            </p>
          </div>
        ) : null}
      </section>

      {/* Country Configuration Summary */}
      <section aria-labelledby="country-config-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="country-config-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {dict.dashboard.countrySummaryTitle}
          </h2>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-cyan-800 transition-colors hover:text-cyan-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>{dict.controls.inspectNormalization}</span>
            <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800">
          <dl className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-4">
            {countrySpecs.map((spec) => (
              <div key={spec.label} className="bg-white px-5 py-4 dark:bg-slate-900">
                <dt className="text-xs text-slate-500 dark:text-slate-400">{spec.label}</dt>
                <dd
                  className={`mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 ${
                    spec.mono ? 'font-mono text-xs tabular-nums sm:text-[13px]' : ''
                  }`}
                >
                  {spec.mono ? <span dir="ltr" className="inline-block">{spec.value}</span> : spec.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-px bg-white px-5 py-4 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dict.dashboard.adminHierarchyLabel}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
              {adminHierarchyText}
            </p>
          </div>
        </div>
      </section>

      {/* Module Implementation Status Table */}
      <section aria-labelledby="readiness-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="readiness-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {dict.dashboard.readinessTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {locale === 'fa-IR'
              ? 'تمام فازهای محلی (فاز صفر تا ۳) پیاده‌سازی شده‌اند؛ تنها اتصال زنده به APIهای خارجی اختیاری و غیرفعال است.'
              : 'All local phases (0 through 3) are implemented; external live provider connectors remain intentionally disabled.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[640px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th scope="col" className="px-5 py-3 text-start">
                  {dict.dashboard.columnModule}
                </th>
                <th scope="col" className="px-5 py-3 text-start">
                  {dict.dashboard.columnScope}
                </th>
                <th scope="col" className="px-5 py-3 text-start whitespace-nowrap">
                  {dict.dashboard.columnStage}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {PHASE_ZERO_READINESS.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5 align-top font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                    <Link
                      to={item.routePath}
                      className="underline-offset-4 hover:text-cyan-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:hover:text-sky-400"
                    >
                      {getLocalizedText(item.title, locale)}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 align-top text-slate-600 dark:text-slate-300">
                    {getLocalizedText(item.scopeNote, locale)}
                  </td>
                  <td className="px-5 py-3.5 align-top whitespace-nowrap text-xs font-medium">
                    <span
                      className={
                        item.isFoundationReady
                          ? 'text-cyan-800 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {item.isFoundationReady
                        ? locale === 'fa-IR'
                          ? 'پیاده‌سازی‌شده'
                          : 'Implemented'
                        : dict.dashboard.statusPlanned}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {getLocalizedText(item.phaseLabel, locale)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bilingual Category Definitions */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="categories-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {dict.dashboard.categoriesTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {dict.dashboard.categoriesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 md:grid-cols-2 dark:border-slate-800 dark:bg-slate-800">
          {categoryGroups.map((group) => (
            <div key={group.id} className="bg-white px-5 py-4 dark:bg-slate-900">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <span className="me-1.5 font-mono text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">
                    {formatNumberForLocale(group.order, locale).padStart(
                      2,
                      locale === 'fa-IR' ? '۰' : '0',
                    )}
                    .
                  </span>{' '}
                  {getLocalizedText(group.name, locale)}
                </h3>
                <span dir="ltr" className="shrink-0 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  {group.code}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-400">
                {getLocalizedText(group.description, locale)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Data Integrity Principles */}
      <section aria-labelledby="integrity-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="integrity-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {dict.dashboard.dataIntegrityTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {dict.dashboard.dataIntegritySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {INTEGRITY_ORDER.map((status) => {
            const info = getIntegrityStatusLabel(status, locale);
            return (
              <div
                key={status}
                className="rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <p
                  dir="ltr"
                  className={`font-mono text-xs font-medium text-cyan-800 dark:text-sky-400 ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  {status}
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {info.title}
                </h3>
                <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
                  {info.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
