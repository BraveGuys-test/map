import type {LocaleCode} from '@packages/shared/src/index';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NavRouteKey =
  | 'dashboard'
  | 'explore'
  | 'businesses'
  | 'marketAnalysis'
  | 'reports'
  | 'dataSources'
  | 'settings';

export interface NavItemConfig {
  key: NavRouteKey;
  path: string;
  labelKey: NavRouteKey;
}

export interface ModuleReadinessItem {
  id: string;
  routePath: string;
  title: {fa: string; en: string};
  scopeNote: {fa: string; en: string};
  phaseLabel: {fa: string; en: string};
  isFoundationReady: boolean;
}

export type ResolvedTheme = 'light' | 'dark';

export interface AppPreferencesState {
  locale: LocaleCode;
  countryCode: string;
  theme: ThemeMode;
}
