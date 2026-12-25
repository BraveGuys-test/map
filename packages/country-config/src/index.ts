import irRawConfig from '@data/countries/ir.json';
import {
  LocalizedTextSchema,
  type LocaleCode,
  type TextDirection,
} from '@packages/shared/src/index';
import {z} from 'zod';

export const AdministrativeLevelSchema = z.object({
  level: z.number().int().positive(),
  code: z.string().min(1),
  name: LocalizedTextSchema,
});

export const BoundingBoxSchema = z.object({
  minLat: z.number().min(-90).max(90),
  minLng: z.number().min(-180).max(180),
  maxLat: z.number().min(-90).max(90),
  maxLng: z.number().min(-180).max(180),
});

export const GeoPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const CountryConfigSchema = z.object({
  code: z.string().length(2),
  name: LocalizedTextSchema,
  defaultLocale: z.enum(['fa-IR', 'en']),
  secondaryLocale: z.enum(['fa-IR', 'en']),
  supportedLocales: z.array(z.enum(['fa-IR', 'en'])).min(1),
  localeDirections: z.object({
    'fa-IR': z.enum(['rtl', 'ltr']),
    en: z.enum(['rtl', 'ltr']),
  }),
  timeZone: z.string().min(1),
  displayCalendar: z.enum(['jalali', 'gregorian']),
  internalDateFormat: z.literal('ISO_8601'),
  currencyCode: z.string().length(3),
  callingCode: z.string().startsWith('+'),
  defaultMapCenter: GeoPointSchema,
  boundingBox: BoundingBoxSchema,
  administrativeLevels: z.array(AdministrativeLevelSchema).min(1),
  phase: z.number().int().nonnegative(),
  status: z.enum(['CONFIGURED', 'PLANNED', 'DISABLED']),
});

export type AdministrativeLevelConfig = z.infer<typeof AdministrativeLevelSchema>;
export type CountryConfig = z.infer<typeof CountryConfigSchema>;

/**
 * Validated Iran (IR) configuration.
 * Loaded from data/countries/ir.json so UI components remain data-driven.
 */
export const IRAN_COUNTRY_CONFIG: CountryConfig = CountryConfigSchema.parse(irRawConfig);

/**
 * Registry designed to support future country expansion.
 * Phase 0 deliberately includes Iran (IR) only.
 */
const COUNTRY_REGISTRY: Readonly<Record<string, CountryConfig>> = {
  IR: IRAN_COUNTRY_CONFIG,
};

export function getCountryConfig(code: string): CountryConfig | undefined {
  return COUNTRY_REGISTRY[code.toUpperCase()];
}

export function getDefaultCountryConfig(): CountryConfig {
  return IRAN_COUNTRY_CONFIG;
}

export function listConfiguredCountries(): readonly CountryConfig[] {
  return Object.values(COUNTRY_REGISTRY);
}

export function resolveCountryDirection(config: CountryConfig, locale: LocaleCode): TextDirection {
  return config.localeDirections[locale] ?? (locale === 'fa-IR' ? 'rtl' : 'ltr');
}
