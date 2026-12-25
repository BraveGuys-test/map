import {RefreshCw} from 'lucide-react';
import {
  formatDisplayDate,
  formatNumberForLocale,
  getLocalizedText,
} from '@packages/shared/src/index';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';
import {DatasetImporter} from '@/modules/ingestion/DatasetImporter';
import {getPhaseZeroOverview} from '@/services/foundationService';
import {useDataStore} from '@/store/useDataStore';

export function DataSourcesPage() {
  const {dict, locale} = useI18n();
  const isFa = locale === 'fa-IR';
  const {candidateSources} = getPhaseZeroOverview();

  const catalogManifest = useDataStore((state) => state.catalogManifest);
  const catalogLoading = useDataStore((state) => state.catalogLoading);
  const loadOpenCatalog = useDataStore((state) => state.loadOpenCatalog);

  const resolveIntegrationLabel = (status: string) => {
    if (status === 'ENABLED') return dict.dataSources.statusEnabled;
    if (status === 'PLANNED_ONLY') return dict.dataSources.statusPlannedOnly;
    return isFa ? 'اتصال زنده غیرفعال' : 'Live connection disabled';
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={dict.dataSources.title}
        description={
          isFa
            ? 'کاتالوگ داده‌های باز تأییدشده ایران (HOTOSM / HDX — آذر ۱۴۰۵)، ابزار ورود فایل محلی و فهرست مستند منابع.'
            : 'Verified open-license Iran datasets (HOTOSM / HDX — Dec 2026), local file importer, and documented source registry.'
        }
      />

      {/* Bundled Real Open Data Catalog */}
      {catalogManifest ? (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {isFa
                  ? 'کاتالوگ داده‌های واقعی ایران (HOTOSM / HDX — OpenStreetMap)'
                  : 'Loaded Real Iran Open Data Catalog (HOTOSM / HDX — OSM)'}
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                {isFa ? 'نسخه اسنپ‌شات:' : 'Snapshot:'}{' '}
                {formatDisplayDate(catalogManifest.snapshotDate, {
                  locale,
                  timeZone: 'Asia/Tehran',
                })}
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                <span dir="ltr" className="font-mono">
                  {catalogManifest.license}
                </span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                {formatNumberForLocale(catalogManifest.totalBundledRecords, locale)}{' '}
                {isFa ? 'رکورد تعاملی از' : 'interactive records of'}{' '}
                {formatNumberForLocale(catalogManifest.totalRawNamedPoisInSource, locale)}{' '}
                {isFa ? 'نقطه نام‌دار' : 'named OSM POIs'}
              </p>
            </div>
            <button
              type="button"
              disabled={catalogLoading}
              onClick={() => void loadOpenCatalog(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${catalogLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {catalogLoading
                  ? isFa
                    ? 'در حال بارگذاری...'
                    : 'Loading...'
                  : isFa
                    ? 'بازنشانی / همگام‌سازی کاتالوگ'
                    : 'Restore / Re-sync Catalog'}
              </span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[640px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-2.5 text-start">{isFa ? 'مجموعه‌داده' : 'Dataset'}</th>
                  <th className="px-4 py-2.5 text-start">{isFa ? 'نمونه محلی' : 'Loaded'}</th>
                  <th className="px-4 py-2.5 text-start">{isFa ? 'کل نقاط نام‌دار منبع' : 'Source Total'}</th>
                  <th className="px-4 py-2.5 text-start">{isFa ? 'مرجع HDX' : 'HDX Source'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {catalogManifest.datasets.map((meta) => (
                  <tr key={meta.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{meta.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {getLocalizedText(meta.note, locale)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-cyan-800 dark:text-sky-400">
                      {formatNumberForLocale(meta.bundledRecordCount, locale)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {formatNumberForLocale(meta.namedFeatureCount, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <span dir="ltr" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {meta.id}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            <span dir="ltr" className="inline-block">
              {catalogManifest.attribution}
            </span>
          </p>
        </section>
      ) : null}

      {/* Phase 1 Real Dataset Importer */}
      <DatasetImporter />

      {/* External Provider Catalog */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isFa ? 'فهرست مستند منابع داده ایران' : 'Documented Data Sources for Iran'}
          </h2>
          <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
            {dict.dataSources.docReferenceNote}
          </p>
        </div>

        <div className="space-y-4">
          {candidateSources.map((source, index) => (
            <article
              key={source.id}
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-baseline sm:justify-between dark:border-slate-800">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  <span className="me-2 font-mono text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">
                    0{index + 1}.
                  </span>
                  {getLocalizedText(source.name, locale)}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{resolveIntegrationLabel(source.integrationStatus)}</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span dir="ltr" className="font-mono">
                    {source.dataAvailability}
                  </span>
                </p>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dict.dataSources.intendedUseLabel}
                  </dt>
                  <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">
                    {getLocalizedText(source.intendedUse, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dict.dataSources.limitationsLabel}
                  </dt>
                  <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">
                    {getLocalizedText(source.limitations, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dict.dataSources.refreshLabel}
                  </dt>
                  <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">
                    {getLocalizedText(source.refreshStrategy, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dict.dataSources.licenseLabel}
                  </dt>
                  <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">
                    <span>{source.license}</span>
                    <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {dict.dataSources.attributionLabel}:{' '}
                      {source.attributionRequired
                        ? dict.dataSources.attributionYes
                        : dict.dataSources.attributionNo}
                    </span>
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
