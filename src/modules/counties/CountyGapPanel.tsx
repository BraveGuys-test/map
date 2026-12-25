import {useMemo, useState} from 'react';
import {Download, Search} from 'lucide-react';
import {getCategoryGroupById} from '@packages/category-registry/src/index';
import {normalizePersianForSearch} from '@packages/data-normalizer/src/index';
import {getProvinceById, listIranProvinces} from '@packages/geo-engine/src/index';
import {formatNumberForLocale, getLocalizedText} from '@packages/shared/src/index';
import {CountyDetailDrawer} from '@/components/CountyDetailDrawer';
import {useI18n} from '@/hooks/useI18n';
import {downloadTextFile} from '@/lib/download';
import {exportCountiesToCsv} from '@/modules/counties/countyAnalysis';
import type {CountyStatRecord} from '@/services/openDataCatalog';
import {useDataStore} from '@/store/useDataStore';

type SortKey = 'gaps_desc' | 'total_asc' | 'total_desc' | 'density_desc';

export function CountyGapPanel() {
  const {locale} = useI18n();
  const isFa = locale === 'fa-IR';
  const countyStats = useDataStore((state) => state.countyStats);
  const provinces = useMemo(() => listIranProvinces(), []);

  const [query, setQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('gaps_desc');
  const [onlyWithMissing, setOnlyWithMissing] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedCounty, setSelectedCounty] = useState<CountyStatRecord | null>(null);

  const PAGE_SIZE = 35;

  const filteredCounties = useMemo(() => {
    if (!countyStats) return [];
    const normQ = normalizePersianForSearch(query, {lowercase: true});
    const list = countyStats.counties.filter((c) => {
      if (provinceFilter !== 'ALL' && c.provinceId !== provinceFilter) return false;
      if (onlyWithMissing && c.missingCount === 0 && c.scarceCount === 0) return false;
      if (normQ) {
        const prov = getProvinceById(c.provinceId);
        const hay = normalizePersianForSearch(
          `${c.fullNameFa} ${c.nameEn} ${prov?.name.fa ?? ''} ${prov?.name.en ?? ''}`,
          {lowercase: true},
        );
        if (!hay.includes(normQ)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'gaps_desc') {
        if (b.missingCount !== a.missingCount) return b.missingCount - a.missingCount;
        if (b.scarceCount !== a.scarceCount) return b.scarceCount - a.scarceCount;
        return a.total - b.total;
      }
      if (sortBy === 'total_asc') return a.total - b.total;
      if (sortBy === 'total_desc') return b.total - a.total;
      return b.densityPer100SqKm - a.densityPer100SqKm;
    });
    return sorted;
  }, [countyStats, query, provinceFilter, onlyWithMissing, sortBy]);

  if (!countyStats) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {isFa
          ? 'آمار تفکیکی شهرستان‌ها در حال بارگذاری است یا در این محیط در دسترس نیست.'
          : 'County-level statistics are loading or unavailable in this environment.'}
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredCounties.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCounties = filteredCounties.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const labelForCat = (catId: string) => {
    const g = getCategoryGroupById(catId);
    return g ? getLocalizedText(g.name, locale) : catId;
  };

  return (
    <div className="space-y-6">
      {/* National Baseline Share Strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-1 border-b border-slate-200 pb-3 sm:flex-row sm:items-baseline sm:justify-between dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isFa
              ? 'الگوی درصدی کل کشور (مبنای مقایسه کمبود در ۴۲۹ شهرستان)'
              : 'National Business Share Baseline (429 Iranian Counties)'}
          </h2>
          <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatNumberForLocale(countyStats.totalClassifiedPois, locale)}{' '}
            {isFa ? 'کسب‌وکار و مکان طبقه‌بندی‌شده در OSM' : 'classified OSM POIs'}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {countyStats.categoryIds.map((catId) => {
            const base = countyStats.nationalBaseline[catId];
            return (
              <div key={catId} className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {labelForCat(catId)}
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatNumberForLocale(base?.sharePct ?? 0, locale)}%
                </p>
                <p className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                  {formatNumberForLocale(base?.count ?? 0, locale)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="county-search" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'جستجوی شهرستان یا استان' : 'Search county or province'}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="county-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={isFa ? 'مثلاً لنده، کاشان، تبریز...' : 'e.g. Kashan, Tabriz...'}
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="county-prov" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'فیلتر استان' : 'Province'}
            </label>
            <select
              id="county-prov"
              value={provinceFilter}
              onChange={(e) => {
                setProvinceFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="ALL">{isFa ? 'همه ۳۱ استان (۴۲۹ شهرستان)' : 'All 31 provinces (429 counties)'}</option>
              {provinces.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {getLocalizedText(prov.name, locale)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="county-sort" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isFa ? 'مرتب‌سازی' : 'Sort by'}
            </label>
            <select
              id="county-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortKey);
                setPage(1);
              }}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="gaps_desc">{isFa ? 'بیشترین دسته غایب / کم‌تعداد' : 'Most missing / scarce categories'}</option>
              <option value="total_asc">{isFa ? 'کمترین تعداد کسب‌وکار' : 'Lowest total POIs'}</option>
              <option value="total_desc">{isFa ? 'بیشترین تعداد کسب‌وکار' : 'Highest total POIs'}</option>
              <option value="density_desc">{isFa ? 'بیشترین چگالی در ۱۰۰ km²' : 'Highest density / 100 km²'}</option>
            </select>
          </div>

          <div className="flex items-end justify-between gap-2 pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyWithMissing}
                onChange={(e) => {
                  setOnlyWithMissing(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300"
              />
              <span>{isFa ? 'فقط دارای کمبود' : 'With gaps only'}</span>
            </label>

            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  exportCountiesToCsv(
                    filteredCounties,
                    countyStats.categoryIds,
                    (pid) => {
                      const pr = getProvinceById(pid);
                      return pr ? getLocalizedText(pr.name, locale) : pid;
                    },
                  ),
                  'mapintel-ir-counties-gap-percentages.csv',
                  'text/csv;charset=utf-8',
                )
              }
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>
        </div>
      </div>

      {/* County Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[780px] border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <th className="px-4 py-3 text-start">{isFa ? 'شهرستان / استان' : 'County / Province'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'کل OSM' : 'Total'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'سهم از استان' : 'Province %'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'غایب در OSM' : 'Missing'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'کم‌تعداد' : 'Scarce'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'برترین دسته (%)' : 'Top Category (%)'}</th>
              <th className="px-4 py-3 text-start">{isFa ? 'کسب‌وکارهای غایب (نمونه)' : 'Missing Examples'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {pagedCounties.map((c) => {
              const prov = getProvinceById(c.provinceId);
              const entries = countyStats.categoryIds.map((id) => ({
                id,
                count: c.categories[id] ?? 0,
              }));
              entries.sort((a, b) => b.count - a.count);
              const top = entries[0];
              const topPct =
                top && c.total > 0 ? Number(((top.count / c.total) * 100).toFixed(1)) : 0;
              const missingCats = entries.filter((e) => e.count === 0);

              return (
                <tr
                  key={c.id}
                  onClick={() => setSelectedCounty(c)}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {isFa ? c.fullNameFa : c.nameEn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {prov ? getLocalizedText(prov.name, locale) : c.provinceId}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumberForLocale(c.total, locale)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {formatNumberForLocale(c.provinceSharePct, locale)}%
                  </td>
                  <td
                    className={`px-4 py-3 font-mono text-xs font-semibold tabular-nums ${
                      c.missingCount > 0
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {formatNumberForLocale(c.missingCount, locale)} /{' '}
                    {formatNumberForLocale(10, locale)}
                  </td>
                  <td
                    className={`px-4 py-3 font-mono text-xs font-semibold tabular-nums ${
                      c.scarceCount > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {formatNumberForLocale(c.scarceCount, locale)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                    {top && top.count > 0 ? (
                      <span>
                        {labelForCat(top.id)}{' '}
                        <span className="font-mono tabular-nums text-cyan-800 dark:text-sky-400">
                          ({formatNumberForLocale(topPct, locale)}%)
                        </span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="max-w-[260px] truncate px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {missingCats.length > 0
                      ? missingCats
                          .slice(0, 3)
                          .map((m) => labelForCat(m.id))
                          .join('، ') +
                        (missingCats.length > 3 ? ` +${formatNumberForLocale(missingCats.length - 3, locale)}` : '')
                      : isFa
                        ? 'همه ۱۰ دسته موجود'
                        : 'All 10 present'}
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
                Math.min(safePage * PAGE_SIZE, filteredCounties.length),
                locale,
              )}{' '}
              {isFa ? 'از' : 'of'} {formatNumberForLocale(filteredCounties.length, locale)}{' '}
              {isFa ? 'شهرستان' : 'counties'}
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

      <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
        {getLocalizedText(countyStats.methodologyNote, locale)}
      </p>

      <CountyDetailDrawer
        county={selectedCounty}
        countyStats={countyStats}
        onClose={() => setSelectedCounty(null)}
      />
    </div>
  );
}
