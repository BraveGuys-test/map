import {useEffect} from 'react';
import {ErrorBoundary} from '@/components/ErrorBoundary';
import {useDocumentSync} from '@/hooks/useI18n';
import {useDataStore} from '@/store/useDataStore';
import {AppRouter} from '@/app/router';

export function AppRoot() {
  useDocumentSync();
  const hydrate = useDataStore((state) => state.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  );
}
