import {Link} from 'react-router-dom';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';

export function NotFoundPage() {
  const {dict} = useI18n();

  return (
    <div className="space-y-8">
      <PageHeader
        title={dict.errors.notFoundTitle}
        description={dict.errors.notFoundMessage}
        action={
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {dict.controls.goToDashboard}
          </Link>
        }
      />
    </div>
  );
}
