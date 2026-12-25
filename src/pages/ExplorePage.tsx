import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {Search} from 'lucide-react';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import {listCategoryGroups} from '@packages/category-registry/src/index';
import {normalizePersianForSearch} from '@packages/data-normalizer/src/index';
import {listIranProvinces} from '@packages/geo-engine/src/index';
import {
  DataIntegrityStatus,
  formatNumberForLocale,
  getIntegrityStatusLabel,
  getLocalizedText,
} from '@packages/shared/src/index';
import {CountyDetailDrawer} from '@/components/CountyDetailDrawer';
import {PageHeader} from '@/components/PageHeader';
import {RecordDetailDrawer} from '@/components/RecordDetailDrawer';
import {useI18n} from '@/hooks/useI18n';
import {IranVectorMap} from '@/modules/map/IranVectorMap';
import type {CountyStatRecord} from '@/services/openDataCatalog';
import {useDataStore} from '@/store/useDataStore';

export function ExplorePage() {
  const {dict, locale} = useI18n();
  const isFa = locale === 'fa-IR';

  const datasets = useDataStore((state) => state.datasets);
  const countyStats = useDataStore((state) => state.countyStats);
  const categoryGroups = useMemo(() => listCategoryGroups(), []);
  const provinces = useMemo(() => listIranProvinces(), []);

  const [boundaryLevel, setBoundaryLevel] = useState<'provinces' | 'counties'>('provinces');
  const [choroplethMode, setChoroplethMode] = useState<'density' | 'gaps'>('density');
  const [datasetFilter, setDatasetFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [showProvinceLabels, setShowProvinceLabels] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showChoropleth, setShowChoropleth] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<BusinessRecord | null>(null);
  const [selectedCounty, setSelectedCounty] = useState<CountyStatRecord | null>(null);

  const filteredRecords = useMemo(() => {
    const normQuery = normalizePersianForSearch(query, {lowercase: true});
    const activeDatasets =
      datasetFilter === 'ALL'
        ? datasets
        : datasets.filter((ds) => ds.id === datasetFilter);
    return activeDatasets.flatMap((ds) => ds.records).filter((rec) => {
      if (categoryFilter !== 'ALL' && rec.categories[0]?.groupId !== categoryFilter) return false;
      if (provinceFilter !== 'ALL' && !rec.regionIds.includes(provinceFilter)) return false;
      if (normQuery) {
        const hay = `${rec.name.searchText} ${rec.alternateName?.searchText ?? ''} ${
          rec.address?.searchText ?? ''
        }`;
        if (!hay.includes(normQuery)) return false;
      }
      return true;
    });
  }, [datasets, datasetFilter, categoryFilter, provinceFilter, query]);

  const geocodedCount = filteredRecords.filter((r) => r.coordinates !== null).length;

  const integrityStatus =
    datasets.length === 0
      ? DataIntegrityStatus.SOURCE_UNAVAILABLE
      : geocodedCount > 0
        ? DataIntegrityStatus.FOUND
        : DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA;
  const statusInfo = getIntegrityStatusLabel(integrityStatus, locale);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.explore.title}
        description={
          isFa
            ? 'کاوش برداری تعاملی ایران بر پایه مرز Natural Earth 50m و نقاط واقعی مجموعه‌داده‌های واردشده.'
            : 'Interactive vector explorer of Iran using Natural Earth 50m geometry and imported user datasets.'
        }
        action={
          <Link
            to="/data-sources"
            className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-900 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {isFa ? 'ورود مجموعه‌داده' : 'Import Dataset'}
          </Link>
        }
      />

      {/* Filter Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="explore-search" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'جستجوی فارسی' : 'Normalized search'}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="explore-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isFa ? 'نام یا نشانی...' : 'Name or address...'}
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="explore-dataset" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'مجموعه‌داده' : 'Dataset'}
            </label>
            <select
              id="explore-dataset"
              value={datasetFilter}
              onChange={(e) => setDatasetFilter(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="ALL">{isFa ? 'همه داده‌های بارگذاری‌شده' : 'All loaded datasets'}</option>
              {datasets.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="explore-category" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'گروه دسته‌بندی' : 'Category group'}
            </label>
            <select
              id="explore-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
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
            <label htmlFor="explore-province" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'استان مرجع' : 'Reference province'}
            </label>
            <select
              id="explore-province"
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="ALL">{isFa ? 'کل ایران (۳۱ استان)' : 'All Iran (31 provinces)'}</option>
              {provinces.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {getLocalizedText(prov.name, locale)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            {/* Boundary level toggle: 31 Provinces vs 429 Counties */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setBoundaryLevel('provinces')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  boundaryLevel === 'provinces'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'استان‌ها (۳۱)' : 'Provinces (31)'}
              </button>
              <button
                type="button"
                onClick={() => setBoundaryLevel('counties')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  boundaryLevel === 'counties'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'شهرستان‌ها (۴۲۹)' : 'Counties (429)'}
              </button>
            </div>

            {boundaryLevel === 'counties' ? (
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setChoroplethMode('gaps')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    choroplethMode === 'gaps'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'نقشه کمبود اصناف' : 'Gap map'}
                </button>
                <button
                  type="button"
                  onClick={() => setChoroplethMode('density')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    choroplethMode === 'density'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'نقشه چگالی' : 'Density'}
                </button>
              </div>
            ) : null}

            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showProvinceLabels}
                onChange={(e) => setShowProvinceLabels(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{isFa ? 'برچسب‌ها' : 'Labels'}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showClusters}
                onChange={(e) => setShowClusters(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{isFa ? 'خوشه‌بندی' : 'Clusters'}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showChoropleth}
                onChange={(e) => setShowChoropleth(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{isFa ? 'رنگ‌آمیزی' : 'Shading'}</span>
            </label>
          </div>

          <p className="text-slate-500 dark:text-slate-400">
            <span>{statusInfo.title}</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            <span dir="ltr" className="font-mono">{integrityStatus}</span>
            {datasets.length > 0 ? (
              <>
                <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                <span className="tabular-nums">
                  {formatNumberForLocale(geocodedCount, locale)}{' '}
                  {isFa ? 'نقطه دارای مختصات' : 'geocoded points'}
                </span>
              </>
            ) : null}
          </p>
        </div>
      </section>

      {/* Interactive Vector Map */}
      <IranVectorMap
        records={filteredRecords}
        selectedRecordId={selectedRecord?.id ?? null}
        onSelectRecord={setSelectedRecord}
        focusProvinceId={provinceFilter === 'ALL' ? null : provinceFilter}
        onSelectProvince={setProvinceFilter}
        selectedCountyId={selectedCounty?.id ?? null}
        onSelectCounty={setSelectedCounty}
        boundaryLevel={boundaryLevel}
        choroplethMode={choroplethMode}
        showProvinceLabels={showProvinceLabels}
        showClusters={showClusters}
        showChoropleth={showChoropleth}
      />

      {datasets.length === 0 ? (
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
          {isFa
            ? 'هیچ مجموعه‌داده کسب‌وکاری بارگذاری نشده است؛ نقشه بالا صرفاً مرز واقعی کشور ایران و موقعیت مرجع مراکز ۳۱ استان را نمایش می‌دهد.'
            : 'No business dataset is currently loaded. The map above shows only Iran’s Natural Earth 50m outline and 31 provincial capital reference coordinates.'}
        </p>
      ) : null}

      <RecordDetailDrawer record={selectedRecord} onClose={() => setSelectedRecord(null)} />
      <CountyDetailDrawer
        county={selectedCounty}
        countyStats={countyStats}
        onClose={() => setSelectedCounty(null)}
      />
    </div>
  );
}
