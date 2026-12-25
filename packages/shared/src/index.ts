import {z} from 'zod';

/**
 * Mandatory data integrity states defined for MAPINTEL.
 * Missing records must never be treated as proof that a real-world business does not exist.
 */
export enum DataIntegrityStatus {
  FOUND = 'FOUND',
  NOT_FOUND_IN_AVAILABLE_DATA = 'NOT_FOUND_IN_AVAILABLE_DATA',
  INSUFFICIENT_DATA = 'INSUFFICIENT_DATA',
  SOURCE_UNAVAILABLE = 'SOURCE_UNAVAILABLE',
}

export const DataIntegrityStatusSchema = z.nativeEnum(DataIntegrityStatus);

export type LocaleCode = 'fa-IR' | 'en';
export type TextDirection = 'rtl' | 'ltr';
export type DisplayCalendar = 'jalali' | 'gregorian';

export interface LocalizedText {
  fa: string;
  en: string;
}

export const LocalizedTextSchema = z.object({
  fa: z.string().min(1),
  en: z.string().min(1),
});

export function getLocalizedText(text: LocalizedText, locale: LocaleCode): string {
  return locale === 'fa-IR' ? text.fa : text.en;
}

export function getDirectionForLocale(locale: LocaleCode): TextDirection {
  return locale === 'fa-IR' ? 'rtl' : 'ltr';
}

const LATIN_TO_PERSIAN_DIGITS: Readonly<Record<string, string>> = {
  '0': '۰',
  '1': '۱',
  '2': '۲',
  '3': '۳',
  '4': '۴',
  '5': '۵',
  '6': '۶',
  '7': '۷',
  '8': '۸',
  '9': '۹',
};

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (digit) => LATIN_TO_PERSIAN_DIGITS[digit] ?? digit);
}

export function formatNumberForLocale(value: number, locale: LocaleCode): string {
  const formatter = new Intl.NumberFormat(locale === 'fa-IR' ? 'fa-IR' : 'en-US');
  return formatter.format(value);
}

export interface FormatDateOptions {
  locale: LocaleCode;
  timeZone?: string;
  calendar?: DisplayCalendar;
  includeTime?: boolean;
}

/**
 * Formats an internal ISO 8601 date string for display.
 * Internal storage must always remain ISO 8601.
 */
export function formatDisplayDate(isoString: string, options: FormatDateOptions): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const timeZone = options.timeZone ?? 'Asia/Tehran';
  const isPersian = options.locale === 'fa-IR';
  const calendar = options.calendar ?? (isPersian ? 'jalali' : 'gregorian');
  const intlLocale = isPersian && calendar === 'jalali' ? 'fa-IR-u-ca-persian' : isPersian ? 'fa-IR' : 'en-US';

  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...(options.includeTime ? {hour: '2-digit', minute: '2-digit'} : {}),
  };

  return new Intl.DateTimeFormat(intlLocale, formatOptions).format(date);
}

export function getIntegrityStatusLabel(
  status: DataIntegrityStatus,
  locale: LocaleCode,
): {title: string; description: string} {
  const labels: Record<DataIntegrityStatus, {fa: {title: string; description: string}; en: {title: string; description: string}}> = {
    [DataIntegrityStatus.FOUND]: {
      fa: {
        title: 'یافت شد',
        description: 'رکورد در منابع داده در دسترس و ثبت‌شده مشاهده شد.',
      },
      en: {
        title: 'Found',
        description: 'Record was observed in the currently loaded data sources.',
      },
    },
    [DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA]: {
      fa: {
        title: 'در داده‌های موجود یافت نشد',
        description: 'نبود رکورد به معنای عدم وجود کسب‌وکار در دنیای واقعی نیست.',
      },
      en: {
        title: 'Not found in available data',
        description: 'Absence in loaded datasets never proves real-world nonexistence.',
      },
    },
    [DataIntegrityStatus.INSUFFICIENT_DATA]: {
      fa: {
        title: 'داده ناکافی',
        description: 'برای ارائه تحلیل یا شاخص قابل اتکا، داده کافی در دسترس نیست.',
      },
      en: {
        title: 'Insufficient data',
        description: 'Available evidence is insufficient to produce a reliable analysis.',
      },
    },
    [DataIntegrityStatus.SOURCE_UNAVAILABLE]: {
      fa: {
        title: 'منبع داده در دسترس نیست',
        description: 'هیچ ارائه‌دهنده داده خارجی یا مجموعه‌داده محلی در این فاز متصل نشده است.',
      },
      en: {
        title: 'Source unavailable',
        description: 'No external data provider or local dataset is connected in this phase.',
      },
    },
  };

  return locale === 'fa-IR' ? labels[status].fa : labels[status].en;
}
