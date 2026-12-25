import {
  getDefaultCountryConfig,
  getCountryConfig,
  resolveCountryDirection,
  type CountryConfig,
} from '@packages/country-config/src/index';
import type {LocaleCode, TextDirection} from '@packages/shared/src/index';
import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import type {ThemeMode} from '@/types/app';

interface AppStoreState {
  countryCode: string;
  locale: LocaleCode;
  theme: ThemeMode;
  sidebarOpen: boolean;
  setLocale: (locale: LocaleCode) => void;
  toggleLocale: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  getActiveCountry: () => CountryConfig;
  getDirection: () => TextDirection;
}

const defaultCountry = getDefaultCountryConfig();

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      countryCode: defaultCountry.code,
      locale: defaultCountry.defaultLocale,
      theme: 'light',
      sidebarOpen: false,

      setLocale: (locale) => set({locale}),

      toggleLocale: () =>
        set((state) => ({
          locale: state.locale === 'fa-IR' ? 'en' : 'fa-IR',
        })),

      setTheme: (theme) => set({theme}),

      toggleTheme: () =>
        set((state) => {
          const prefersDark =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-color-scheme: dark)').matches;
          const currentlyDark = state.theme === 'dark' || (state.theme === 'system' && prefersDark);
          return {theme: currentlyDark ? 'light' : 'dark'};
        }),

      setSidebarOpen: (open) => set({sidebarOpen: open}),

      getActiveCountry: () => getCountryConfig(get().countryCode) ?? defaultCountry,

      getDirection: () => resolveCountryDirection(get().getActiveCountry(), get().locale),
    }),
    {
      name: 'mapintel-ir-preferences-v1',
      partialize: (state) => ({
        countryCode: state.countryCode,
        locale: state.locale,
        theme: state.theme,
      }),
    },
  ),
);
