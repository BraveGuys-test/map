import {useMemo, useState} from 'react';
import {BarChart3, Plus, Trash2} from 'lucide-react';
import {
  computeComparisonMatrix,
  computeCompetitorAnalysis,
  computeCoverageAnalysis,
  computeMarketGaps,
  computeOpportunityScores,
} from '@packages/analytics-engine/src/index';
import {getCategoryGroupById, listCategoryGroups} from '@packages/category-registry/src/index';
import {getProvinceById, listIranProvinces, type GeoCoordinate} from '@packages/geo-engine/src/index';
import {
  DataIntegrityStatus,
  formatDisplayDate,
  formatNumberForLocale,
  getLocalizedText,
} from '@packages/shared/src/index';
import {EmptyState} from '@/components/EmptyState';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';
import {CountyGapPanel} from '@/modules/counties/CountyGapPanel';
import {IranVectorMap} from '@/modules/map/IranVectorMap';
import {useDataStore} from '@/store/useDataStore';

type AnalysisTab =
  | 'counties'
  | 'coverage'
  | 'competitors'
  | 'gaps'
  | 'opportunities'
  | 'scenarios'
  | 'comparison';

interface CandidateSite {
  id: string;
  label: string;
  coordinates: GeoCoordinate;
}

const DEFAULT_CANDIDATES: CandidateSite[] = [
  {id: 'cand-tehran', label: 'Tehran (center)', coordinates: {latitude: 35.6892, longitude: 51.389}},
  {id: 'cand-isfahan', label: 'Isfahan (center)', coordinates: {latitude: 32.6546, longitude: 51.668}},
  {id: 'cand-shiraz', label: 'Shiraz (center)', coordinates: {latitude: 29.5918, longitude: 52.5837}},
];

export function MarketAnalysisPage() {
  const {dict, locale} = useI18n();
  const isFa = locale === 'fa-IR';
  const datasets = useDataStore((state) => state.datasets);
  const records = useMemo(() => datasets.flatMap((d) => d.records), [datasets]);
  const categoryGroups = useMemo(() => listCategoryGroups(), []);
  const provinces = useMemo(() => listIranProvinces(), []);

  const [activeTab, setActiveTab] = useState<AnalysisTab>('counties');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [target, setTarget] = useState<GeoCoordinate>({latitude: 35.6892, longitude: 51.389});
  const [comparisonDim, setComparisonDim] = useState<'category' | 'province'>('category');

  const [distWeight, setDistWeight] = useState(40);
  const [densityWeight, setDensityWeight] = useState(40);
  const [confWeight, setConfWeight] = useState(20);

  const [candidates, setCandidates] = useState<CandidateSite[]>(DEFAULT_CANDIDATES);
  const [newLabel, setNewLabel] = useState('');
  const [newLat, setNewLat] = useState('36.2605');
  const [newLng, setNewLng] = useState('59.6168');

  const coverageResult = useMemo(() => computeCoverageAnalysis(records), [records]);
  const competitorResult = useMemo(
    () =>
      computeCompetitorAnalysis(
        records,
        target,
        radiusKm,
        categoryFilter === 'ALL' ? null : categoryFilter,
      ),
    [records, target, radiusKm, categoryFilter],
  );
  const gapsResult = useMemo(
    () => computeMarketGaps(records, categoryFilter === 'ALL' ? null : categoryFilter),
    [records, categoryFilter],
  );
  const opportunityResult = useMemo(
    () =>
      computeOpportunityScores(
        records,
        candidates,
        radiusKm,
        {
          competitionDistanceWeight: distWeight,
          lowDensityWeight: densityWeight,
          dataConfidenceWeight: confWeight,
        },
        categoryFilter === 'ALL' ? null : categoryFilter,
      ),
    [records, candidates, radiusKm, distWeight, densityWeight, confWeight, categoryFilter],
  );
  const comparisonResult = useMemo(
    () => computeComparisonMatrix(records, comparisonDim),
    [records, comparisonDim],
  );

  const tabs: {id: AnalysisTab; fa: string; en: string}[] = [
    {id: 'counties', fa: 'شهرستان‌ها و درصد اصناف', en: 'Counties & % Share'},
    {id: 'coverage', fa: 'پوشش و کیفیت', en: 'Coverage'},
    {id: 'competitors', fa: 'هوش رقابت', en: 'Competitors'},
    {id: 'gaps', fa: 'شکاف بازار', en: 'Market Gaps'},
    {id: 'opportunities', fa: 'امتیاز فرصت', en: 'Opportunity'},
    {id: 'scenarios', fa: 'سناریوها', en: 'Scenarios'},
    {id: 'comparison', fa: 'مقایسه', en: 'Comparison'},
  ];

  const handleAddCandidate = () => {
    const lat = Number(newLat);
    const lng = Number(newLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return;
    }
    setCandidates((prev) => [
      ...prev.slice(0, 5),
      {
        id: `cand-${Date.now()}`,
        label: newLabel.trim() || `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
        coordinates: {latitude: lat, longitude: lng},
      },
    ]);
    setNewLabel('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.marketAnalysis.title}
        description={
          isFa
            ? 'تحلیل پوشش، رقابت، شکاف بازار، امتیازدهی شفاف فرصت و مقایسه سناریوها صرفاً بر پایه داده‌های واقعی بارگذاری‌شده.'
            : 'Coverage, competitor rings, market gaps, explainable opportunity scoring, and scenario comparison computed strictly from loaded datasets.'
        }
      />

      {/* Tabs */}
      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {isFa ? t.fa : t.en}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0: 429-County Gaps & Category Percentages */}
      {activeTab === 'counties' ? (
        <CountyGapPanel />
      ) : records.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
          title={
            isFa
              ? 'داده‌ای برای اجرای موتورهای تحلیلی موجود نیست'
              : 'No dataset loaded for analysis engines'
          }
          description={
            isFa
              ? 'الگوریتم‌های تحلیل پوشش، رقابت، شکاف بازار، فرصت و مقایسه سناریو آماده اجرا هستند؛ برای مشاهده نتایج واقعی بدون آمار ساختگی، یک فایل CSV، JSON یا GeoJSON بارگذاری کنید.'
              : 'Coverage, competitor, market gap, opportunity scoring, and scenario engines are ready. Import a CSV, JSON, or GeoJSON dataset to compute real metrics.'
          }
          integrityStatus={DataIntegrityStatus.SOURCE_UNAVAILABLE}
          primaryAction={{
            label: isFa ? 'ورود مجموعه‌داده' : 'Import Dataset',
            to: '/data-sources',
          }}
          secondaryAction={{label: dict.controls.goToDashboard, to: '/'}}
        />
      ) : (
        <div className="space-y-6">
          {/* Shared category & radius controls for spatial tabs */}
          {(activeTab === 'competitors' ||
            activeTab === 'gaps' ||
            activeTab === 'opportunities' ||
            activeTab === 'scenarios') && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <label htmlFor="ma-cat" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFa ? 'فیلتر دسته' : 'Category filter'}
                </label>
                <select
                  id="ma-cat"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="ALL">{isFa ? 'همه دسته‌ها' : 'All categories'}</option>
                  {categoryGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {getLocalizedText(g.name, locale)}
                    </option>
                  ))}
                </select>
              </div>
              {activeTab !== 'gaps' ? (
                <div>
                  <label htmlFor="ma-radius" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isFa ? 'شعاع تحلیل (کیلومتر)' : 'Analysis radius (km)'}
                  </label>
                  <input
                    id="ma-radius"
                    type="number"
                    min={0.5}
                    max={100}
                    step={0.5}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Math.max(0.5, Number(e.target.value) || 3))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              ) : null}
              {activeTab === 'competitors' ? (
                <div>
                  <label htmlFor="ma-prov-jump" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isFa ? 'انتخاب مرکز استان' : 'Jump to province capital'}
                  </label>
                  <select
                    id="ma-prov-jump"
                    defaultValue="ir-tehran"
                    onChange={(e) => {
                      const p = getProvinceById(e.target.value);
                      if (p) setTarget({latitude: p.latitude, longitude: p.longitude});
                    }}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {provinces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getLocalizedText(p.name, locale)} ({getLocalizedText(p.capital, locale)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 1: COVERAGE */}
          {activeTab === 'coverage' && coverageResult.payload ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
                {[
                  {
                    label: isFa ? 'کل رکوردها' : 'Total Records',
                    value: formatNumberForLocale(coverageResult.payload.totalRecords, locale),
                  },
                  {
                    label: isFa ? 'نرخ دارای مختصات' : 'Coordinate Rate',
                    value: `${formatNumberForLocale(coverageResult.payload.coordinateRate, locale)}%`,
                  },
                  {
                    label: isFa ? 'نرخ دارای نشانی' : 'Address Rate',
                    value: `${formatNumberForLocale(coverageResult.payload.addressRate, locale)}%`,
                  },
                  {
                    label: isFa ? 'منابع متمایز' : 'Unique Sources',
                    value: formatNumberForLocale(coverageResult.payload.uniqueSourceCount, locale),
                  },
                ].map((item) => (
                  <div key={item.label} className="bg-white px-5 py-4 dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isFa ? 'توزیع بر اساس گروه دسته‌بندی' : 'Distribution by Category Group'}
                  </h2>
                  <div className="mt-4 space-y-3">
                    {coverageResult.payload.categoryCounts.map((row) => {
                      const group = getCategoryGroupById(row.groupId);
                      const pct = Math.round((row.count / coverageResult.payload!.totalRecords) * 100);
                      return (
                        <div key={row.groupId} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-700 dark:text-slate-300">
                              {group ? getLocalizedText(group.name, locale) : row.groupId}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {formatNumberForLocale(row.count, locale)} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-cyan-700 dark:bg-sky-400"
                              style={{width: `${pct}%`}}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isFa ? 'کیفیت، محدوده و تازگی داده' : 'Quality, Bounds & Freshness'}
                  </h2>
                  <dl className="mt-4 divide-y divide-slate-200 text-sm dark:divide-slate-800">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-600 dark:text-slate-400">
                        {isFa ? 'داخل محدوده ایران' : 'Within Iran bounding box'}
                      </dt>
                      <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {coverageResult.payload.withinIranBounds} / {coverageResult.payload.withCoordinates}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-600 dark:text-slate-400">HIGH / MEDIUM / LOW / UNKNOWN</dt>
                      <dd dir="ltr" className="font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                        {coverageResult.payload.confidenceBreakdown.HIGH} /{' '}
                        {coverageResult.payload.confidenceBreakdown.MEDIUM} /{' '}
                        {coverageResult.payload.confidenceBreakdown.LOW} /{' '}
                        {coverageResult.payload.confidenceBreakdown.UNKNOWN}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-600 dark:text-slate-400">
                        {isFa ? 'جدیدترین زمان بازیابی' : 'Latest retrieval'}
                      </dt>
                      <dd className="text-xs text-slate-900 dark:text-slate-100">
                        {coverageResult.payload.latestRetrievedIso
                          ? formatDisplayDate(coverageResult.payload.latestRetrievedIso, {
                              locale,
                              timeZone: 'Asia/Tehran',
                              includeTime: true,
                            })
                          : '—'}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>
            </div>
          ) : null}

          {/* TAB 2: COMPETITORS */}
          {activeTab === 'competitors' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <IranVectorMap
                  records={records.filter(
                    (r) => categoryFilter === 'ALL' || r.categories[0]?.groupId === categoryFilter,
                  )}
                  markerTarget={target}
                  onSelectCoordinate={setTarget}
                  showProvinceLabels={false}
                />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {isFa
                    ? 'برای تغییر نقطه هدف، روی نقشه کلیک کنید یا از منوی انتخاب استان استفاده نمایید.'
                    : 'Click anywhere on the map to reposition the target coordinate.'}
                </p>
              </div>
              <div className="space-y-4 lg:col-span-2">
                {competitorResult.payload ? (
                  <>
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs font-medium text-cyan-800 dark:text-sky-400">
                        <span dir="ltr" className="font-mono">{competitorResult.integrityStatus}</span>
                      </p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        {getLocalizedText(competitorResult.summary, locale)}
                      </p>
                      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-slate-500">{isFa ? 'نزدیک‌ترین فاصله' : 'Nearest'}</dt>
                          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {competitorResult.payload.nearestDistanceKm !== null
                              ? `${competitorResult.payload.nearestDistanceKm} km`
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">{isFa ? 'تراکم' : 'Density'}</dt>
                          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {competitorResult.payload.densityPerSqKm} /km²
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                            <th className="px-4 py-2 text-start">{isFa ? 'شعاع' : 'Ring'}</th>
                            <th className="px-4 py-2 text-start">{isFa ? 'تعداد' : 'Count'}</th>
                            <th className="px-4 py-2 text-start">{isFa ? 'تراکم' : 'Density'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {competitorResult.payload.rings.map((ring) => (
                            <tr key={ring.radiusKm}>
                              <td className="px-4 py-2 font-mono tabular-nums">{ring.radiusKm} km</td>
                              <td className="px-4 py-2 font-mono tabular-nums">{ring.count}</td>
                              <td className="px-4 py-2 font-mono tabular-nums">{ring.densityPerSqKm} /km²</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                    title={isFa ? 'داده مکانی کافی نیست' : 'Insufficient geocoded records'}
                    description={getLocalizedText(competitorResult.summary, locale)}
                    integrityStatus={competitorResult.integrityStatus}
                  />
                )}
              </div>
            </div>
          ) : null}

          {/* TAB 3: MARKET GAPS */}
          {activeTab === 'gaps' ? (
            gapsResult.payload ? (
              <div className="space-y-4">
                <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-6 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  {isFa
                    ? 'هشدار روش‌شناسی: کاهش تعداد رکورد در یک استان در داده‌های موجود لزوماً به معنای تقاضای پاسخ‌داده‌نشده نیست و می‌تواند ناشی از پوشش کمتر منبع داده باشد.'
                    : 'Methodology caveat: Lower record counts in available data do not prove unmet demand; they may reflect uneven source coverage.'}
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full min-w-[560px] text-start text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                        <th className="px-4 py-3 text-start">{isFa ? 'استان' : 'Province'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'مشاهده‌شده' : 'Observed'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'میانگین برابر' : 'Equal Share'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'نسبت شکاف' : 'Gap Ratio'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'هشدار' : 'Caveat'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {gapsResult.payload.entries.map((entry) => {
                        const prov = getProvinceById(entry.provinceId);
                        return (
                          <tr key={entry.provinceId}>
                            <td className="px-4 py-3 font-medium">
                              {prov ? getLocalizedText(prov.name, locale) : entry.provinceId}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums">{entry.observedCount}</td>
                            <td className="px-4 py-3 font-mono tabular-nums">{entry.expectedEqualShare}</td>
                            <td className="px-4 py-3 font-mono tabular-nums">{entry.gapRatio}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{entry.caveat}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                title={isFa ? 'داده کافی برای مقایسه شکاف بازار نیست' : 'Insufficient data for gap analysis'}
                description={
                  isFa
                    ? 'حداقل ۳ رکورد در حداقل ۲ استان متمایز لازم است تا مقایسه نسبی انجام شود.'
                    : 'At least 3 records across 2 distinct provinces are required for relative gap analysis.'
                }
                integrityStatus={gapsResult.integrityStatus}
              />
            )
          ) : null}

          {/* TAB 4 & 5: OPPORTUNITIES & SCENARIOS */}
          {(activeTab === 'opportunities' || activeTab === 'scenarios') ? (
            <div className="space-y-6">
              {activeTab === 'opportunities' ? (
                <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isFa ? 'وزن‌های شفاف مدل امتیازدهی' : 'Transparent Scoring Weights'}
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span>{isFa ? 'فاصله از نزدیک‌ترین رقیب' : 'Nearest Competitor Distance'}: {distWeight}</span>
                      <input type="range" min={0} max={100} value={distWeight} onChange={(e) => setDistWeight(Number(e.target.value))} className="w-full" />
                    </label>
                    <label className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span>{isFa ? 'تراکم کمتر محلی' : 'Lower Local Density'}: {densityWeight}</span>
                      <input type="range" min={0} max={100} value={densityWeight} onChange={(e) => setDensityWeight(Number(e.target.value))} className="w-full" />
                    </label>
                    <label className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span>{isFa ? 'اطمینان داده' : 'Data Confidence'}: {confWeight}</span>
                      <input type="range" min={0} max={100} value={confWeight} onChange={(e) => setConfWeight(Number(e.target.value))} className="w-full" />
                    </label>
                  </div>
                </section>
              ) : (
                <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isFa ? 'افزودن گزینه مکانی برای مقایسه' : 'Add Candidate Location'}
                  </h2>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder={isFa ? 'نام گزینه (مثال: مشهد - مرکز)' : 'Label (e.g. Mashhad)'}
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={newLat}
                      onChange={(e) => setNewLat(e.target.value)}
                      placeholder="Latitude"
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={newLng}
                      onChange={(e) => setNewLng(e.target.value)}
                      placeholder="Longitude"
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={handleAddCandidate}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-cyan-800 px-3 text-xs font-medium text-white hover:bg-cyan-900 dark:bg-sky-500 dark:text-slate-950"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {isFa ? 'افزودن گزینه' : 'Add Site'}
                    </button>
                  </div>
                </section>
              )}

              {opportunityResult.payload ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full min-w-[680px] text-start text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                        <th className="px-4 py-3 text-start">{isFa ? 'گزینه مکانی' : 'Candidate Site'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'امتیاز کل' : 'Total Score'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'در شعاع' : 'In Radius'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'نزدیک‌ترین' : 'Nearest'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'فاصله / تراکم / اطمینان' : 'Dist / Dens / Conf'}</th>
                        <th className="px-4 py-3 text-start" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {opportunityResult.payload.sites.map((site) => (
                        <tr key={site.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{site.label}</p>
                            <p dir="ltr" className="font-mono text-[11px] text-slate-500">
                              {site.coordinates.latitude}, {site.coordinates.longitude}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-base font-semibold tabular-nums text-cyan-800 dark:text-sky-400">
                            {site.totalScore}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums">{site.competitorsInRadius}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">
                            {site.nearestDistanceKm !== null ? `${site.nearestDistanceKm} km` : '—'}
                          </td>
                          <td dir="ltr" className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                            {site.distanceFactor} / {site.densityFactor} / {site.confidenceFactor}
                          </td>
                          <td className="px-4 py-3">
                            {candidates.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => setCandidates((prev) => prev.filter((c) => c.id !== site.id))}
                                aria-label={`Remove ${site.label}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                  title={isFa ? 'داده دارای مختصات کافی نیست' : 'Insufficient geocoded records'}
                  description={
                    isFa
                      ? 'برای محاسبه امتیاز شفاف فرصت، حداقل ۳ رکورد دارای مختصات جغرافیایی نیاز است.'
                      : 'At least 3 geocoded records are required to compute transparent opportunity scores.'
                  }
                  integrityStatus={opportunityResult.integrityStatus}
                />
              )}
            </div>
          ) : null}

          {/* TAB 6: COMPARISON MATRIX */}
          {activeTab === 'comparison' ? (
            <div className="space-y-4">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setComparisonDim('category')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    comparisonDim === 'category'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'بر اساس دسته‌بندی' : 'By Category'}
                </button>
                <button
                  type="button"
                  onClick={() => setComparisonDim('province')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    comparisonDim === 'province'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'بر اساس استان' : 'By Province'}
                </button>
              </div>

              {comparisonResult.payload && comparisonResult.payload.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full min-w-[560px] text-start text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                        <th className="px-4 py-3 text-start">{comparisonDim === 'category' ? (isFa ? 'دسته' : 'Category') : (isFa ? 'استان' : 'Province')}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'تعداد رکورد' : 'Records'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'دارای مختصات' : 'Geocoded'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'دارای نشانی' : 'With Address'}</th>
                        <th className="px-4 py-3 text-start">{isFa ? 'میانگین اطمینان' : 'Avg Confidence'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {comparisonResult.payload.map((row) => (
                        <tr key={row.id}>
                          <td className="px-4 py-3 font-medium">{isFa ? row.labelFa : row.labelEn}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{row.recordCount}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{row.geocodedCount}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{row.addressCount}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">
                            {row.avgConfidence !== null ? `${row.avgConfidence}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
