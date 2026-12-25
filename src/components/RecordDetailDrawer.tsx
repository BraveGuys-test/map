import {X} from 'lucide-react';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import {getCategoryGroupById} from '@packages/category-registry/src/index';
import {getProvinceById} from '@packages/geo-engine/src/index';
import {
  formatDisplayDate,
  getIntegrityStatusLabel,
  getLocalizedText,
} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';

interface RecordDetailDrawerProps {
  record: BusinessRecord | null;
  onClose: () => void;
}

export function RecordDetailDrawer({record, onClose}: RecordDetailDrawerProps) {
  const {locale} = useI18n();
  if (!record) return null;

  const isFa = locale === 'fa-IR';
  const statusInfo = getIntegrityStatusLabel(record.integrityStatus, locale);
  const firstCat = record.categories[0];
  const groupDef = firstCat ? getCategoryGroupById(firstCat.groupId) : undefined;
  const provRef = record.regionIds[0] ? getProvinceById(record.regionIds[0]) : undefined;
  const prov = record.provenance[0];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-950/45"
        aria-hidden="true"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto border-s border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-medium text-cyan-800 dark:text-sky-400">
              {statusInfo.title} · <span dir="ltr" className="font-mono">{record.integrityStatus}</span>
            </p>
            <h2 className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-slate-100">
              {record.name.displayText}
            </h2>
            {record.alternateName ? (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {record.alternateName.displayText}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFa ? 'بستن جزئیات رکورد' : 'Close record details'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="divide-y divide-slate-200 px-6 text-sm dark:divide-slate-800">
          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'متن جستجوی نرمال‌شده (searchText)' : 'Normalized search text (searchText)'}
            </dt>
            <dd className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200">
              {record.name.searchText}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'نشانی اصلی' : 'Display address'}
            </dt>
            <dd className="mt-1 text-slate-800 dark:text-slate-200">
              {record.address?.displayText ?? '—'}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'دسته‌بندی' : 'Category'}
            </dt>
            <dd className="mt-1 text-slate-800 dark:text-slate-200">
              {groupDef ? getLocalizedText(groupDef.name, locale) : firstCat?.groupId ?? '—'}
              {firstCat?.rawSourceTag ? (
                <span className="ms-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                  ({firstCat.rawSourceTag})
                </span>
              ) : null}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'استان مرجع' : 'Reference province'}
            </dt>
            <dd className="mt-1 text-slate-800 dark:text-slate-200">
              {provRef ? getLocalizedText(provRef.name, locale) : record.regionIds[0] ?? '—'}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'مختصات جغرافیایی' : 'Coordinates'}
            </dt>
            <dd className="mt-1 font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
              {record.coordinates ? (
                <span dir="ltr" className="inline-block">
                  {record.coordinates.latitude}, {record.coordinates.longitude}
                </span>
              ) : (
                '—'
              )}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFa ? 'اطمینان داده' : 'Data confidence'}
            </dt>
            <dd className="mt-1 text-slate-800 dark:text-slate-200">
              <span className="font-mono text-xs">{record.confidence.level}</span>
              {record.confidence.score !== null ? (
                <span className="ms-2 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  ({Math.round(record.confidence.score * 100)}%)
                </span>
              ) : null}
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {record.confidence.basis}
              </p>
            </dd>
          </div>

          {prov ? (
            <div className="py-4">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isFa ? 'منشأ داده و زمان بازیابی' : 'Provenance & retrieval timestamp'}
              </dt>
              <dd className="mt-1 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-medium">{prov.providerName}</p>
                <p>
                  {isFa ? 'شناسه منبع:' : 'Source ID:'}{' '}
                  <span dir="ltr" className="font-mono">{prov.sourceId}</span>
                </p>
                <p>
                  {isFa ? 'مجوز:' : 'License:'} {prov.license}
                </p>
                {prov.attributionText ? (
                  <p>{prov.attributionText}</p>
                ) : null}
                <p>
                  {formatDisplayDate(prov.retrievedAtIso, {
                    locale,
                    timeZone: 'Asia/Tehran',
                    includeTime: true,
                  })}
                </p>
                <p dir="ltr" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {prov.retrievedAtIso}
                </p>
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </div>
  );
}
