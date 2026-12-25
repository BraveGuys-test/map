import {useEffect} from 'react';
import {getDictionary} from '@/lib/i18n';
import {useAppStore} from '@/store/useAppStore';

export function useI18n() {
  const locale = useAppStore((state) => state.locale);
  const getDirection = useAppStore((state) => state.getDirection);
  const direction = getDirection();
  const dict = getDictionary(locale);

  return {locale, direction, dict, isRtl: direction === 'rtl'};
}

/**
 * Keeps <html lang dir> and dark mode class synchronized with persisted Zustand preferences.
 */
export function useDocumentSync(): void {
  const locale = useAppStore((state) => state.locale);
  const theme = useAppStore((state) => state.theme);
  const getDirection = useAppStore((state) => state.getDirection);

  useEffect(() => {
    const dir = getDirection();
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    document.title =
      locale === 'fa-IR'
        ? 'MAPINTEL IR — پلتفرم هوش جغرافیایی و بازار'
        : 'MAPINTEL IR — Geographic & Market Intelligence Platform';
  }, [locale, getDirection]);

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = () => {
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldUseDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldUseDark);
    };

    applyTheme();

    if (theme === 'system' && typeof window.matchMedia === 'function') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [theme]);
}
