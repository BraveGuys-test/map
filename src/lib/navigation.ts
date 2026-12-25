import type {NavItemConfig} from '@/types/app';

export const PRIMARY_NAV_ITEMS: readonly NavItemConfig[] = [
  {key: 'dashboard', path: '/', labelKey: 'dashboard'},
  {key: 'explore', path: '/explore', labelKey: 'explore'},
  {key: 'businesses', path: '/businesses', labelKey: 'businesses'},
  {key: 'marketAnalysis', path: '/market-analysis', labelKey: 'marketAnalysis'},
  {key: 'reports', path: '/reports', labelKey: 'reports'},
  {key: 'dataSources', path: '/data-sources', labelKey: 'dataSources'},
  {key: 'settings', path: '/settings', labelKey: 'settings'},
];
