import {useMemo} from 'react';
import {Download, X} from 'lucide-react';
import {getCategoryGroupById} from '@packages/category-registry/src/index';
import {exportToJson} from '@packages/data-normalizer/src/exporter';
import {getProvinceById} from '@packages/geo-engine/src/index';
import {formatNumberForLocale, getLocalizedText} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';
import {downloadTextFile} from '@/lib/download';
import {analyzeCountyCategories} from '@/modules/counties/countyAnalysis';
import type {CountyStatRecord, CountyStatsDataset} from '@/services/openDataCatalog';

interface CountyDetailDrawerProps {
  county: CountyStatRecord | null;
  countyStats: CountyStatsDataset | null;
  onClose: () => void;
}

export function CountyDetailDrawer({county, countyStats, onClose}: CountyDetailDrawerProps) {
  const {locale} = useI18n();
  const isFa = locale === 'fa-IR';

  const breakdown = useMemo(() => {
    if (!county || !countyStats) return [];
    return analyzeCountyCategories(county, countyStats).sort((a, b) => b.sharePct - a.sharePct);
  }, [county, countyStats]);

  if (!county || !countyStats) return null;

  const province = getProvinceById(county.provinceId);
  const missingItems = breakdown.filter((b) => b.status === 'NOT_IN_OSM');
  const scarceItems = breakdown.filter((b) => b.status === 'SCARCE');
  const maxPct = Math.max(
    1,
    ...breakdown.map((item) => Math.max(item.sharePct, item.nationalSharePct)),
  );

  const labelForCat = (catId: string) => {
    const group = getCategoryGroupById(catId);
    return group ? getLocalizedText(group.name, locale) : catId;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? county.fullNameFa : county.nameEn}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-s border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-cyan-800 dark:text-sky-400">
              {county.id} · {province ? getLocalizedText(province.name, locale) : county.provinceId}
            </p>
            <h2 className="mt-0.5 truncate text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isFa ? county.fullNameFa : county.nameEn}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  exportToJson({
                    county,
                    breakdown,
                    source: countyStats.source,
                    license: countyStats.license,
                    methodology: countyStats.methodologyNote,
                  }),
                  `mapintel-county-${county.id}.json`,
                  'application/json;charset=utf-8',
                )
              }
              aria-label={isFa ? 'دانلود JSON شهرستان' : 'Download county JSON'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isFa ? 'بستن پنل' : 'Close drawer'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
            <div className="bg-white px-3.5 py-3 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa ? 'کل نقاط OSM' : 'Total POIs'}
              </p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumberForLocale(county.total, locale)}
              </p>
            </div>
            <div className="bg-white px-3.5 py-3 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa ? 'سهم از استان' : 'Province %'}
              </p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumberForLocale(county.provinceSharePct, locale)}%
              </p>
            </div>
            <div className="bg-white px-3.5 py-3 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa ? 'سهم از کشور' : 'Iran %'}
              </p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumberForLocale(county.nationalSharePct, locale)}%
              </p>
            </div>
            <div className="bg-white px-3.5 py-3 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa ? 'چگالی / ۱۰۰km²' : 'Per 100 km²'}
              </p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumberForLocale(county.densityPer100SqKm, locale)}
              </p>
            </div>
          </div>

          {/* Missing & Scarce summary */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <h3 className="text-xs font-semibold text-rose-800 dark:text-rose-400">
                {isFa
                  ? `دسته‌های ثبت‌نشده در OSM (${formatNumberForLocale(missingItems.length, locale)} از ۱۰)`
                  : `Not Recorded in OSM (${missingItems.length} of 10)`}
              </h3>
              <p className="mt-1 text-xs leading-6 text-slate-700 dark:text-slate-300">
                {missingItems.length > 0
                  ? missingItems.map((i) => labelForCat(i.categoryId)).join(' · ')
                  : isFa
                    ? 'همه ۱۰ گروه دسته‌بندی حداقل ۱ رکورد ثبت‌شده در OSM دارند.'
                    : 'All 10 category groups have at least 1 recorded POI in OSM.'}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-400">
                {isFa
                  ? `دسته‌های کم‌تعداد نسبت به میانگین کشور (${formatNumberForLocale(scarceItems.length, locale)} دسته)`
                  : `Scarce vs National OSM Average (${scarceItems.length})`}
              </h3>
              <p className="mt-1 text-xs leading-6 text-slate-700 dark:text-slate-300">
                {scarceItems.length > 0
                  ? scarceItems
                      .map(
                        (i) =>
                          `${labelForCat(i.categoryId)} (${formatNumberForLocale(i.count, locale)} · ${formatNumberForLocale(i.sharePct, locale)}%)`,
                      )
                      .join(' · ')
                  : isFa
                    ? 'هیچ دسته کم‌تعدادی نسبت به میانگین کشوری مشاهده نشد.'
                    : 'No categories fall below the scarcity threshold.'}
              </p>
            </div>
          </div>

          {/* 10-category percentage comparison vs national average */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isFa
                  ? 'درصد کسب‌وکارها به تفکیک دسته (مقایسه با میانگین کشور)'
                  : 'Business Share by Category vs National Average'}
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa ? 'خط عمودی: میانگین ایران' : 'Tick: Iran avg'}
              </span>
            </div>

            <div className="space-y-3">
              {breakdown.map((item) => {
                const countyWidth = (item.sharePct / maxPct) * 100;
                const avgLeft = (item.nationalSharePct / maxPct) * 100;
                const barColor =
                  item.status === 'NOT_IN_OSM'
                    ? 'bg-rose-400 dark:bg-rose-500'
                    : item.status === 'SCARCE'
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : 'bg-cyan-800 dark:bg-sky-400';
                return (
                  <div key={item.categoryId} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {labelForCat(item.categoryId)}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                        {formatNumberForLocale(item.count, locale)}{' '}
                        <span className="text-slate-400 dark:text-slate-500">·</span>{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {formatNumberForLocale(item.sharePct, locale)}%
                        </strong>{' '}
                        <span className="text-slate-400 dark:text-slate-500">
                          ({isFa ? 'کشور:' : 'nat:'}{' '}
                          {formatNumberForLocale(item.nationalSharePct, locale)}%)
                        </span>
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{width: `${Math.max(item.count > 0 ? 1.5 : 0, countyWidth)}%`}}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900/65 dark:bg-white/75"
                        style={{insetInlineStart: `${Math.min(99, avgLeft)}%`}}
                        title={`${item.nationalSharePct}%`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="border-t border-slate-200 pt-3 text-[11px] leading-6 text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {getLocalizedText(countyStats.methodologyNote, locale)}
          </p>
        </div>
      </div>
    </div>
  );
}
