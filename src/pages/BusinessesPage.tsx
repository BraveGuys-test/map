import {useMemo, useState} from 'react';
import {Building2, Download, Search} from 'lucide-react';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import {getCategoryGroupById, listCategoryGroups} from '@packages/category-registry/src/index';
import {exportRecordsToCsv, exportRecordsToGeoJson} from '@packages/data-normalizer/src/exporter';
import {normalizePersianForSearch} from '@packages/data-normalizer/src/index';
import {getProvinceById, listIranProvinces} from '@packages/geo-engine/src/index';
import {
  DataIntegrityStatus,
  formatNumberForLocale,
  getLocalizedText,
} from '@packages/shared/src/index';
import {EmptyState} from '@/components/EmptyState';
import {PageHeader} from '@/components/PageHeader';
import {RecordDetailDrawer} from '@/components/RecordDetailDrawer';
import {useI18n} from '@/hooks/useI18n';
import {downloadTextFile} from '@/lib/download';
import {useDataStore} from '@/store/useDataStore';

export function BusinessesPage() {
  const {dict, locale} = useI18n();
  const isFa = locale === 'fa-IR';

  const datasets = useDataStore((state) => state.datasets);
  const allRecords = useMemo(() => datasets.flatMap((d) => d.records), [datasets]);
  const categoryGroups = useMemo(() => listCategoryGroups(), []);
  const provinces = useMemo(() => listIranProvinces(), []);

  const [tab, setTab] = useState<'records' | 'categories'>('records');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [coordsOnly, setCoordsOnly] = useState(false);
  const PAGE_SIZE = 60;
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<BusinessRecord | null>(null);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = normalizePersianForSearch(query, {lowercase: true});
    return allRecords.filter((rec) => {
      if (categoryFilter !== 'ALL' && rec.categories[0]?.groupId !== categoryFilter) return false;
      if (provinceFilter !== 'ALL' && !rec.regionIds.includes(provinceFilter)) return false;
      if (coordsOnly && rec.coordinates === null) return false;
      if (normalizedQuery) {
        const hay = `${rec.name.searchText} ${rec.alternateName?.searchText ?? ''} ${
          rec.address?.searchText ?? ''
        }`;
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [allRecords, query, categoryFilter, provinceFilter, coordsOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = useMemo(
    () => filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRecords, safePage],
  );

  const filteredCategories = useMemo(() => {
    const normalizedQuery = normalizePersianForSearch(query, {lowercase: true});
    if (!normalizedQuery) return categoryGroups;

    return categoryGroups.filter((group) => {
      const searchable = normalizePersianForSearch(
        [
          group.name.fa,
          group.name.en,
          group.description.fa,
          group.description.en,
          group.code,
          String(group.order),
          ...group.sampleSubcategories.fa,
          ...group.sampleSubcategories.en,
        ].join(' '),
        {lowercase: true},
      );
      return searchable.includes(normalizedQuery);
    });
  }, [categoryGroups, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.businesses.title}
        description={
          isFa
            ? 'کشف، جستجوی نرمال‌شده فارسی و بررسی منشأ رکوردهای کسب‌وکار و رجیستری دسته‌بندی‌ها.'
            : 'Discover, search with Persian normalization, and inspect provenance across loaded business records and taxonomy definitions.'
        }
      />

      {/* Segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'records'}
            onClick={() => setTab('records')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors ${
              tab === 'records'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isFa ? 'رکوردهای بارگذاری‌شده' : 'Loaded Records'} (
            {formatNumberForLocale(allRecords.length, locale)})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            onClick={() => setTab('categories')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors ${
              tab === 'categories'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isFa ? 'تعاریف دسته‌بندی' : 'Category Definitions'} (
            {formatNumberForLocale(categoryGroups.length, locale)})
          </button>
        </div>

        {tab === 'records' && filteredRecords.length > 0 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  exportRecordsToCsv(filteredRecords),
                  'mapintel-ir-filtered.csv',
                  'text/csv;charset=utf-8',
                )
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  exportRecordsToGeoJson(filteredRecords),
                  'mapintel-ir-filtered.geojson',
                  'application/geo+json;charset=utf-8',
                )
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              GeoJSON
            </button>
          </div>
        ) : null}
      </div>

      {tab === 'records' ? (
        datasets.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
            title={dict.businesses.emptyTitle}
            description={
              isFa
                ? 'برای جستجو، فیلتر و بررسی رکوردهای واقعی، یک فایل CSV، JSON یا GeoJSON از صفحه منابع داده وارد کنید.'
                : 'Import a CSV, JSON, or GeoJSON file on the Data Sources page to search, filter, and inspect real business records.'
            }
            integrityStatus={DataIntegrityStatus.SOURCE_UNAVAILABLE}
            primaryAction={{
              label: isFa ? 'ورود مجموعه‌داده' : 'Import Dataset',
              to: '/data-sources',
            }}
            secondaryAction={{label: dict.controls.inspectNormalization, to: '/settings'}}
          />
        ) : (
          <div className="space-y-4">
            {/* Search & filters */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <label htmlFor="biz-search" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFa ? 'جستجو (نرمال‌شده فارسی)' : 'Search (Persian-normalized)'}
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="biz-search"
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder={isFa ? 'نام، نام دوم یا نشانی...' : 'Name or address...'}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="biz-cat" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFa ? 'گروه دسته‌بندی' : 'Category'}
                </label>
                <select
                  id="biz-cat"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="ALL">{isFa ? 'همه دسته‌ها' : 'All categories'}</option>
                  {categoryGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {getLocalizedText(group.name, locale)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="biz-prov" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFa ? 'استان مرجع' : 'Province'}
                </label>
                <select
                  id="biz-prov"
                  value={provinceFilter}
                  onChange={(e) => {
                    setProvinceFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="ALL">{isFa ? 'همه استان‌ها' : 'All provinces'}</option>
                  {provinces.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {getLocalizedText(prov.name, locale)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end pb-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={coordsOnly}
                    onChange={(e) => {
                      setCoordsOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="rounded border-slate-300"
                  />
                  <span>{isFa ? 'فقط دارای مختصات' : 'Geocoded records only'}</span>
                </label>
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" aria-hidden="true" />}
                title={
                  isFa
                    ? 'در داده‌های موجود رکوردی یافت نشد'
                    : 'No matching records in available data'
                }
                description={
                  isFa
                    ? 'نبود رکورد در نتایج جستجو یا فایل‌های واردشده هرگز به معنای عدم وجود آن کسب‌وکار در دنیای واقعی نیست.'
                    : 'Absence in imported datasets or filtered results never proves a business does not exist in the real world.'
                }
                integrityStatus={DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full min-w-[720px] border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                      <th className="px-4 py-3 text-start">{isFa ? 'نام (displayText)' : 'Name'}</th>
                      <th className="px-4 py-3 text-start">{isFa ? 'دسته' : 'Category'}</th>
                      <th className="px-4 py-3 text-start">{isFa ? 'استان' : 'Province'}</th>
                      <th className="px-4 py-3 text-start">{isFa ? 'مختصات' : 'Coordinates'}</th>
                      <th className="px-4 py-3 text-start">{isFa ? 'اطمینان' : 'Confidence'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {pagedRecords.map((rec) => {
                      const cat = rec.categories[0]
                        ? getCategoryGroupById(rec.categories[0].groupId)
                        : undefined;
                      const prov = rec.regionIds[0] ? getProvinceById(rec.regionIds[0]) : undefined;
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => setSelectedRecord(rec)}
                          className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {rec.name.displayText}
                            </p>
                            {rec.address ? (
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                {rec.address.displayText}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                            {cat ? getLocalizedText(cat.name, locale) : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                            {prov ? getLocalizedText(prov.name, locale) : '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                            {rec.coordinates ? (
                              <span dir="ltr" className="inline-block">
                                {rec.coordinates.latitude.toFixed(4)},{' '}
                                {rec.coordinates.longitude.toFixed(4)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {rec.confidence.level}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {totalPages > 1 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <span className="tabular-nums">
                      {isFa ? 'نمایش' : 'Showing'}{' '}
                      {formatNumberForLocale((safePage - 1) * PAGE_SIZE + 1, locale)}–
                      {formatNumberForLocale(
                        Math.min(safePage * PAGE_SIZE, filteredRecords.length),
                        locale,
                      )}{' '}
                      {isFa ? 'از' : 'of'} {formatNumberForLocale(filteredRecords.length, locale)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="min-h-[32px] rounded-md border border-slate-300 px-3 font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        {isFa ? 'قبلی' : 'Previous'}
                      </button>
                      <span className="font-mono tabular-nums">
                        {formatNumberForLocale(safePage, locale)} /{' '}
                        {formatNumberForLocale(totalPages, locale)}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="min-h-[32px] rounded-md border border-slate-300 px-3 font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        {isFa ? 'بعدی' : 'Next'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {formatNumberForLocale(filteredCategories.length, locale)}{' '}
              {dict.businesses.categoriesCountLabel}
            </p>
            <div className="w-full sm:w-80">
              <label htmlFor="category-definition-search" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {dict.businesses.searchLabel}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="category-definition-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={dict.businesses.searchPlaceholder}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 md:grid-cols-2 dark:border-slate-800 dark:bg-slate-800">
            {filteredCategories.map((group) => (
              <div key={group.id} className="bg-white px-5 py-4 dark:bg-slate-900">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {getLocalizedText(group.name, locale)}
                  </h3>
                  <span dir="ltr" className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    {group.code}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
                  {getLocalizedText(group.description, locale)}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {(isFa ? group.sampleSubcategories.fa : group.sampleSubcategories.en).join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <RecordDetailDrawer record={selectedRecord} onClose={() => setSelectedRecord(null)} />
    </div>
  );
}
