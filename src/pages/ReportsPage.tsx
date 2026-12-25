import {useMemo, useState} from 'react';
import {Download, FileText, Printer, Trash2} from 'lucide-react';
import {
  computeComparisonMatrix,
  computeCoverageAnalysis,
} from '@packages/analytics-engine/src/index';
import type {SavedReportSnapshot} from '@packages/business-schema/src/index';
import {
  exportRecordsToCsv,
  exportRecordsToGeoJson,
  exportToJson,
} from '@packages/data-normalizer/src/exporter';
import {
  DataIntegrityStatus,
  formatDisplayDate,
  formatNumberForLocale,
  getLocalizedText,
} from '@packages/shared/src/index';
import {EmptyState} from '@/components/EmptyState';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';
import {downloadTextFile} from '@/lib/download';
import {useDataStore} from '@/store/useDataStore';

type ReportType = 'coverage' | 'category_summary' | 'full_audit';

export function ReportsPage() {
  const {dict, locale} = useI18n();
  const isFa = locale === 'fa-IR';

  const datasets = useDataStore((state) => state.datasets);
  const records = useMemo(() => datasets.flatMap((d) => d.records), [datasets]);
  const reports = useDataStore((state) => state.reports);
  const addReport = useDataStore((state) => state.addReport);
  const removeReport = useDataStore((state) => state.removeReport);

  const [reportType, setReportType] = useState<ReportType>('coverage');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null,
    [reports, selectedReportId],
  );

  const handleGenerateReport = async () => {
    if (records.length === 0) return;

    const coverage = computeCoverageAnalysis(records);
    const catMatrix = computeComparisonMatrix(records, 'category');
    const provMatrix = computeComparisonMatrix(records, 'province');
    const nowIso = new Date().toISOString();

    const titles: Record<ReportType, {fa: string; en: string}> = {
      coverage: {fa: 'گزارش پوشش و کیفیت داده', en: 'Coverage & Data Quality Report'},
      category_summary: {fa: 'گزارش خلاصه دسته‌بندی‌ها', en: 'Category Summary Report'},
      full_audit: {fa: 'گزارش ممیزی جامع منشأ و داده‌ها', en: 'Full Provenance & Data Audit'},
    };

    const dataSnapshot: Record<string, unknown> =
      reportType === 'coverage'
        ? {coverage: coverage.payload}
        : reportType === 'category_summary'
          ? {categories: catMatrix.payload, totalRecords: records.length}
          : {
              coverage: coverage.payload,
              categories: catMatrix.payload,
              provinces: provMatrix.payload,
            };

    const snapshot: SavedReportSnapshot = {
      id: `rpt-${Date.now().toString(36)}`,
      reportType,
      title: titles[reportType],
      countryCode: 'IR',
      integrityStatus: DataIntegrityStatus.FOUND,
      datasetIds: datasets.map((d) => d.id),
      sourcesConsulted: coverage.sourcesConsulted,
      summaryText: coverage.summary,
      methodologyNote: {
        fa: 'تمامی ارقام صرفاً از مجموعه‌داده‌های بارگذاری‌شده محاسبه شده‌اند. نبود رکورد به معنای عدم وجود کسب‌وکار در دنیای واقعی نیست.',
        en: 'All figures are computed strictly from locally loaded datasets. Absence of a record never proves real-world nonexistence.',
      },
      dataSnapshot,
      generatedAtIso: nowIso,
    };

    await addReport(snapshot);
    setSelectedReportId(snapshot.id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.reports.title}
        description={
          isFa
            ? 'تولید، نگهداری و خروجی گزارش‌های تحلیلی مستند به منشأ داده و زمان بازیابی.'
            : 'Generate, store, and export provenance-backed analytical reports and datasets.'
        }
        action={
          records.length > 0 ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{isFa ? 'چاپ / ذخیره PDF' : 'Print / Save PDF'}</span>
            </button>
          ) : undefined
        }
      />

      {records.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title={dict.reports.emptyTitle}
          description={
            isFa
              ? 'برای تولید گزارش واقعی همراه با جدول منشأ داده و خروجی CSV/JSON/GeoJSON، ابتدا یک مجموعه‌داده وارد کنید.'
              : 'Import a CSV, JSON, or GeoJSON dataset first to generate provenance-backed reports and exports.'
          }
          integrityStatus={DataIntegrityStatus.SOURCE_UNAVAILABLE}
          primaryAction={{
            label: isFa ? 'ورود مجموعه‌داده' : 'Import Dataset',
            to: '/data-sources',
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Generator + Bulk Export bar */}
          <section className="no-print rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div>
                  <label htmlFor="report-type" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isFa ? 'نوع گزارش' : 'Report Type'}
                  </label>
                  <select
                    id="report-type"
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value as ReportType)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="coverage">{isFa ? 'پوشش و کیفیت داده' : 'Coverage & Quality'}</option>
                    <option value="category_summary">{isFa ? 'خلاصه دسته‌بندی‌ها' : 'Category Summary'}</option>
                    <option value="full_audit">{isFa ? 'ممیزی جامع منشأ و داده‌ها' : 'Full Provenance Audit'}</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateReport()}
                  className="min-h-[40px] whitespace-nowrap rounded-lg bg-cyan-800 px-5 py-2 text-sm font-medium text-white hover:bg-cyan-900 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  {isFa ? 'تولید و ذخیره گزارش' : 'Generate & Save Snapshot'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      exportRecordsToCsv(records),
                      'mapintel-ir-all-records.csv',
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  CSV (Excel UTF-8)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      exportRecordsToGeoJson(records),
                      'mapintel-ir-all-records.geojson',
                      'application/geo+json;charset=utf-8',
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  GeoJSON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      exportToJson({datasets, generatedAtIso: new Date().toISOString()}),
                      'mapintel-ir-all-records.json',
                      'application/json;charset=utf-8',
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  JSON
                </button>
              </div>
            </div>
          </section>

          {/* Saved Reports + Detail View */}
          {reports.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="no-print space-y-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isFa ? 'گزارش‌های ذخیره‌شده' : 'Saved Snapshots'} (
                  {formatNumberForLocale(reports.length, locale)})
                </h2>
                <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  {reports.map((rpt) => (
                    <li
                      key={rpt.id}
                      className={`flex items-start justify-between gap-2 px-4 py-3 ${
                        selectedReport?.id === rpt.id
                          ? 'bg-cyan-50/70 dark:bg-sky-500/10'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(rpt.id)}
                        className="min-w-0 flex-1 text-start"
                      >
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {getLocalizedText(rpt.title, locale)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatDisplayDate(rpt.generatedAtIso, {
                            locale,
                            timeZone: 'Asia/Tehran',
                            includeTime: true,
                          })}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeReport(rpt.id)}
                        aria-label={isFa ? 'حذف گزارش' : 'Delete report'}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {selectedReport ? (
                <article className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                    <div>
                      <p className="font-mono text-xs text-cyan-800 dark:text-sky-400">
                        {selectedReport.integrityStatus}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {getLocalizedText(selectedReport.title, locale)}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {formatDisplayDate(selectedReport.generatedAtIso, {
                          locale,
                          timeZone: 'Asia/Tehran',
                          includeTime: true,
                        })}{' '}
                        <span className="mx-1.5">·</span>
                        <span dir="ltr" className="font-mono">{selectedReport.generatedAtIso}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          exportToJson(selectedReport),
                          `${selectedReport.id}.json`,
                          'application/json;charset=utf-8',
                        )
                      }
                      className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {isFa ? 'دانلود JSON گزارش' : 'Download Snapshot JSON'}
                    </button>
                  </div>

                  <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">
                    {getLocalizedText(selectedReport.summaryText, locale)}
                  </p>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {isFa ? 'جدول منشأ داده‌های استفاده‌شده' : 'Sources Consulted & Provenance'}
                    </h3>
                    <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      <table className="w-full min-w-[440px] text-start text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
                            <th className="px-3 py-2 text-start">{isFa ? 'منبع' : 'Provider'}</th>
                            <th className="px-3 py-2 text-start">{isFa ? 'مجوز' : 'License'}</th>
                            <th className="px-3 py-2 text-start">{isFa ? 'زمان بازیابی' : 'Retrieved (ISO)'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {selectedReport.sourcesConsulted.map((src) => (
                            <tr key={src.sourceId}>
                              <td className="px-3 py-2 font-medium">{src.providerName}</td>
                              <td className="px-3 py-2">{src.license}</td>
                              <td dir="ltr" className="px-3 py-2 font-mono text-[11px]">{src.retrievedAtIso}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {isFa ? 'خلاصه داده‌های محاسبه‌شده (JSON)' : 'Computed Snapshot Payload (JSON)'}
                    </h3>
                    <pre
                      dir="ltr"
                      className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {JSON.stringify(selectedReport.dataSnapshot, null, 2)}
                    </pre>
                  </div>

                  <p className="border-t border-slate-200 pt-3 text-xs leading-6 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {getLocalizedText(selectedReport.methodologyNote, locale)}
                  </p>
                </article>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
