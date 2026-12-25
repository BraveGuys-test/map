import {useMemo, useRef, useState, type ChangeEvent} from 'react';
import {Download, FileUp, Trash2} from 'lucide-react';
import {
  buildImportedDataset,
  generateBlankCsvTemplate,
  generateBlankGeoJsonTemplate,
  parseRawImportFile,
  suggestColumnMapping,
  type ColumnMapping,
  type ParsedRawDataset,
} from '@packages/data-normalizer/src/importer';
import {exportRecordsToCsv, exportRecordsToGeoJson} from '@packages/data-normalizer/src/exporter';
import {createNormalizedTextPair} from '@packages/data-normalizer/src/index';
import type {ImportedDataset} from '@packages/business-schema/src/index';
import {formatDisplayDate, formatNumberForLocale} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';
import {downloadTextFile} from '@/lib/download';
import {useDataStore} from '@/store/useDataStore';

const EMPTY_MAPPING: ColumnMapping = {
  name: '',
  alternateName: '',
  address: '',
  latitude: '',
  longitude: '',
  category: '',
  province: '',
  sourceRecordId: '',
};

export function DatasetImporter() {
  const {locale} = useI18n();
  const isFa = locale === 'fa-IR';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const datasets = useDataStore((state) => state.datasets);
  const addDataset = useDataStore((state) => state.addDataset);
  const removeDataset = useDataStore((state) => state.removeDataset);

  const [parsed, setParsed] = useState<ParsedRawDataset | null>(null);
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [datasetName, setDatasetName] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [providerName, setProviderName] = useState('');
  const [license, setLicense] = useState('User-retained ownership');
  const [attributionText, setAttributionText] = useState('');
  const [datasetVersion, setDatasetVersion] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<ImportedDataset | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setLastSummary(null);
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const result = parseRawImportFile(file.name, content);
      if (result.rows.length === 0) {
        setErrorMsg(
          isFa
            ? 'فایل انتخاب‌شده هیچ ردیف داده‌ای ندارد.'
            : 'The selected file contains no data rows.',
        );
        return;
      }
      const suggested = suggestColumnMapping(result.columns);
      setParsed(result);
      setFileName(file.name);
      setMapping(suggested);
      setDatasetName(file.name.replace(/\.(csv|json|geojson)$/i, ''));
      setSourceId(`user-${file.name.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`);
      setProviderName(isFa ? 'داده واردشده توسط کاربر' : 'User-uploaded dataset');
    } catch (err) {
      setParsed(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isFa
            ? 'خواندن فایل ناموفق بود.'
            : 'Failed to parse file.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const previewRows = useMemo(() => {
    if (!parsed || !mapping.name) return [];
    return parsed.rows.slice(0, 5).map((row, idx) => {
      const rawName = row[mapping.name] ?? '';
      const pair = createNormalizedTextPair(rawName);
      return {
        rowIndex: idx + 1,
        displayText: pair.displayText || '—',
        searchText: pair.searchText || '—',
        lat: mapping.latitude ? row[mapping.latitude] ?? '' : '',
        lng: mapping.longitude ? row[mapping.longitude] ?? '' : '',
        cat: mapping.category ? row[mapping.category] ?? '' : '',
      };
    });
  }, [parsed, mapping]);

  const handleConfirmImport = async () => {
    if (!parsed) return;
    if (!mapping.name) {
      setErrorMsg(
        isFa
          ? 'انتخاب ستون نام کسب‌وکار الزامی است.'
          : 'Please map the business name column before importing.',
      );
      return;
    }

    const built = buildImportedDataset(parsed, mapping, {
      datasetName,
      fileName,
      sourceId,
      providerName,
      license,
      attributionText,
      datasetVersion,
    });

    await addDataset(built);
    setLastSummary(built);
    setParsed(null);
    setErrorMsg(null);
  };

  const mappingFields: {key: keyof ColumnMapping; labelFa: string; labelEn: string; required?: boolean}[] = [
    {key: 'name', labelFa: 'نام کسب‌وکار *', labelEn: 'Business Name *', required: true},
    {key: 'alternateName', labelFa: 'نام دوم / انگلیسی', labelEn: 'Alternate Name'},
    {key: 'address', labelFa: 'نشانی', labelEn: 'Address'},
    {key: 'latitude', labelFa: 'عرض جغرافیایی (Lat)', labelEn: 'Latitude'},
    {key: 'longitude', labelFa: 'طول جغرافیایی (Lng)', labelEn: 'Longitude'},
    {key: 'category', labelFa: 'دسته‌بندی / برچسب', labelEn: 'Category / Tag'},
    {key: 'province', labelFa: 'استان / شهر', labelEn: 'Province / City'},
    {key: 'sourceRecordId', labelFa: 'شناسه رکورد منبع', labelEn: 'Source Record ID'},
  ];

  return (
    <div className="space-y-6">
      {/* Importer Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isFa
                ? 'ورود مجموعه‌داده کاربر (CSV، JSON، GeoJSON)'
                : 'Import User Dataset (CSV, JSON, GeoJSON)'}
            </h2>
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
              {isFa
                ? 'فایل‌ها به‌صورت کاملاً محلی در مرورگر (IndexedDB) پردازش و اعتبارسنجی می‌شوند. هیچ داده‌ای به سرور خارجی ارسال نمی‌شود.'
                : 'Files are parsed, Persian-normalized, and validated strictly locally in your browser (IndexedDB). No external upload occurs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  generateBlankCsvTemplate(),
                  'mapintel-ir-template.csv',
                  'text/csv;charset=utf-8',
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isFa ? 'قالب خام CSV' : 'Blank CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  generateBlankGeoJsonTemplate(),
                  'mapintel-ir-template.geojson',
                  'application/geo+json;charset=utf-8',
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isFa ? 'قالب خام GeoJSON' : 'Blank GeoJSON'}</span>
            </button>
          </div>
        </div>

        {/* File Picker */}
        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-6 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <FileUp className="h-5 w-5 shrink-0 text-cyan-800 dark:text-sky-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {parsed
                  ? `${fileName} (${formatNumberForLocale(parsed.rows.length, locale)} ${
                      isFa ? 'ردیف' : 'rows'
                    })`
                  : isFa
                    ? 'یک فایل CSV، JSON یا GeoJSON با کدگذاری UTF-8 انتخاب کنید'
                    : 'Choose a UTF-8 CSV, JSON array, or GeoJSON FeatureCollection file'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isFa
                  ? 'نرمال‌سازی خودکار ي/ك عربی، ارقام فارسی/عربی و بررسی محدوده ایران'
                  : 'Automatic Persian normalization, digit conversion, bounds checking, and duplicate detection'}
              </p>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              id="dataset-file-input"
              type="file"
              accept=".csv,.json,.geojson"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isFa ? 'انتخاب فایل' : 'Select File'}
            </button>
          </div>
        </div>

        {errorMsg ? (
          <p role="alert" className="mt-4 text-sm font-medium text-rose-700 dark:text-rose-400">
            {errorMsg}
          </p>
        ) : null}

        {/* Mapping + Provenance step */}
        {parsed ? (
          <div className="mt-6 space-y-6 border-t border-slate-200 pt-6 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isFa ? '۱. تطبیق ستون‌ها' : '1. Map Columns'}
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {mappingFields.map((field) => (
                  <div key={field.key}>
                    <label
                      htmlFor={`map-${field.key}`}
                      className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      {isFa ? field.labelFa : field.labelEn}
                    </label>
                    <select
                      id={`map-${field.key}`}
                      value={mapping[field.key]}
                      required={field.required}
                      onChange={(e) =>
                        setMapping((prev) => ({...prev, [field.key]: e.target.value}))
                      }
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">{isFa ? '— بدون تطبیق —' : '— Unmapped —'}</option>
                      {parsed.columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isFa ? '۲. متادیتای منشأ داده (Provenance)' : '2. Provenance Metadata'}
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="meta-ds-name" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'نام مجموعه‌داده' : 'Dataset Name'}
                  </label>
                  <input
                    id="meta-ds-name"
                    type="text"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-provider" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'نام ارائه‌دهنده / مرجع' : 'Provider Name'}
                  </label>
                  <input
                    id="meta-provider"
                    type="text"
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-license" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'مجوز استفاده' : 'License'}
                  </label>
                  <input
                    id="meta-license"
                    type="text"
                    value={license}
                    onChange={(e) => setLicense(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-source-id" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'شناسه منبع' : 'Source ID'}
                  </label>
                  <input
                    id="meta-source-id"
                    dir="ltr"
                    type="text"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-version" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'نسخه (اختیاری)' : 'Version (optional)'}
                  </label>
                  <input
                    id="meta-version"
                    type="text"
                    value={datasetVersion}
                    onChange={(e) => setDatasetVersion(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-attr" className="mb-1 block text-xs text-slate-600 dark:text-slate-300">
                    {isFa ? 'متن ارجاع (اختیاری)' : 'Attribution (optional)'}
                  </label>
                  <input
                    id="meta-attr"
                    type="text"
                    value={attributionText}
                    onChange={(e) => setAttributionText(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {previewRows.length > 0 ? (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isFa ? '۳. پیش‌نمایش نرمال‌سازی (۵ ردیف نخست)' : '3. Normalization Preview (first 5 rows)'}
                </h3>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full min-w-[520px] border-collapse text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                        <th className="px-3 py-2 text-start">#</th>
                        <th className="px-3 py-2 text-start">displayText</th>
                        <th className="px-3 py-2 text-start">searchText</th>
                        <th className="px-3 py-2 text-start">{isFa ? 'مختصات' : 'Coordinates'}</th>
                        <th className="px-3 py-2 text-start">{isFa ? 'دسته' : 'Category'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {previewRows.map((row) => (
                        <tr key={row.rowIndex}>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-400">{row.rowIndex}</td>
                          <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{row.displayText}</td>
                          <td className="px-3 py-2 font-mono text-cyan-900 dark:text-sky-300">{row.searchText}</td>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {row.lat && row.lng ? `${row.lat}, ${row.lng}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.cat || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleConfirmImport()}
                className="min-h-[40px] rounded-lg bg-cyan-800 px-5 py-2 text-sm font-medium text-white hover:bg-cyan-900 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isFa ? 'اعتبارسنجی و ذخیره در مرورگر' : 'Validate & Save Dataset'}
              </button>
              <button
                type="button"
                onClick={() => setParsed(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isFa ? 'انصراف' : 'Cancel'}
              </button>
            </div>
          </div>
        ) : null}

        {/* Import Validation Summary */}
        {lastSummary ? (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-800/50">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {isFa ? 'مجموعه‌داده با موفقیت ذخیره شد:' : 'Dataset saved successfully:'}{' '}
              {lastSummary.name}
            </p>
            <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
              {isFa ? 'معتبر:' : 'Valid:'} {formatNumberForLocale(lastSummary.validRecordCount, locale)} ·{' '}
              {isFa ? 'ردشده:' : 'Rejected:'} {formatNumberForLocale(lastSummary.rejectedRowCount, locale)} ·{' '}
              {isFa ? 'خارج از ایران:' : 'Outside bounds:'}{' '}
              {formatNumberForLocale(lastSummary.outsideBoundsCount, locale)} ·{' '}
              {isFa ? 'احتمال تکرار:' : 'Duplicate candidates:'}{' '}
              {formatNumberForLocale(lastSummary.duplicateCandidateCount, locale)}
            </p>
          </div>
        ) : null}
      </section>

      {/* Loaded Datasets List */}
      {datasets.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isFa ? 'مجموعه‌داده‌های ذخیره‌شده محلی' : 'Locally Loaded Datasets'}
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[680px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 text-start">{isFa ? 'نام و منبع' : 'Dataset & Source'}</th>
                  <th className="px-4 py-3 text-start">{isFa ? 'قالب' : 'Format'}</th>
                  <th className="px-4 py-3 text-start">{isFa ? 'رکورد معتبر' : 'Valid Rows'}</th>
                  <th className="px-4 py-3 text-start">{isFa ? 'تاریخ ورود' : 'Imported'}</th>
                  <th className="px-4 py-3 text-start">{isFa ? 'عملیات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {datasets.map((ds) => (
                  <tr key={ds.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{ds.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {ds.metadata.providerName} · {ds.metadata.license}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs uppercase text-slate-600 dark:text-slate-300">
                      {ds.format}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                      {formatNumberForLocale(ds.validRecordCount, locale)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {formatDisplayDate(ds.importedAtIso, {locale, timeZone: 'Asia/Tehran'})}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile(
                              exportRecordsToCsv(ds.records),
                              `${ds.id}.csv`,
                              'text/csv;charset=utf-8',
                            )
                          }
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile(
                              exportRecordsToGeoJson(ds.records),
                              `${ds.id}.geojson`,
                              'application/geo+json;charset=utf-8',
                            )
                          }
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          GeoJSON
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeDataset(ds.id)}
                          aria-label={isFa ? `حذف ${ds.name}` : `Delete ${ds.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
