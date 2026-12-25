import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {getIntegrityStatusLabel, type DataIntegrityStatus} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  integrityStatus?: DataIntegrityStatus;
  primaryAction?: {
    label: string;
    to: string;
  };
  secondaryAction?: {
    label: string;
    to: string;
  };
}

export function EmptyState({
  icon,
  title,
  description,
  integrityStatus,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  const {locale} = useI18n();
  const statusInfo = integrityStatus ? getIntegrityStatusLabel(integrityStatus, locale) : null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white px-6 py-10 sm:px-10 sm:py-12 dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-2xl flex-col items-start gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-cyan-800 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400">
          {icon}
        </div>
        {statusInfo && integrityStatus ? (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{statusInfo.title}</span>
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span dir="ltr" className="font-mono">
              {integrityStatus}
            </span>
          </p>
        ) : null}
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">{description}</p>
        {(primaryAction || secondaryAction) && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {primaryAction ? (
              <Link
                to={primaryAction.to}
                className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {primaryAction.label}
              </Link>
            ) : null}
            {secondaryAction ? (
              <Link
                to={secondaryAction.to}
                className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
