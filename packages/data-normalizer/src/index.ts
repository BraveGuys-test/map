/**
 * Persian text normalization utilities for MAPINTEL IR.
 *
 * Design invariant:
 * - Always preserve original display text unaltered.
 * - Produce normalized search text separately for indexing, matching, and deduplication.
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const ARABIC_TO_PERSIAN_CHAR_MAP: Readonly<Record<string, string>> = {
  // Arabic Yeh variants -> Persian Yeh (U+06CC)
  '\u064A': '\u06CC', // ي
  '\u0649': '\u06CC', // ى
  '\u0626': '\u06CC', // ئ (search folding)
  '\u06D2': '\u06CC', // ے
  // Arabic Kaf variants -> Persian Kaf (U+06A9)
  '\u0643': '\u06A9', // ك
  '\u06AA': '\u06A9', // ڪ
  // Arabic Heh / Teh Marbuta folding for safe search normalization
  '\u0629': '\u0647', // ة -> ه
  '\u06C0': '\u0647', // ۀ -> ه
};

// Arabic diacritics (harakat), tatweel (kashida), and invisible directional marks
const DIACRITICS_AND_TATWEEL_REGEX = /[\u064B-\u065F\u0670\u0640]/g;
const DIRECTIONAL_MARKS_REGEX = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const ZWNJ = '\u200C';
const MULTIPLE_SPACES_REGEX = /\s+/g;

export type HalfSpaceMode = 'preserve' | 'space' | 'remove';

export interface PersianNormalizationOptions {
  /** Normalize Arabic Yeh variants to Persian Yeh (ی). Default: true */
  normalizeYeh?: boolean;
  /** Normalize Arabic Kaf variants to Persian Kaf (ک). Default: true */
  normalizeKaf?: boolean;
  /** Normalize Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII (0-9). Default: true */
  normalizeDigits?: boolean;
  /** Strip Arabic diacritics and tatweel. Default: true */
  stripDiacritics?: boolean;
  /** Remove invisible directional marks and BOM. Default: true */
  stripDirectionalMarks?: boolean;
  /** How to treat Persian half-space (ZWNJ U+200C) for search. Default: 'space' */
  halfSpaceMode?: HalfSpaceMode;
  /** Collapse consecutive whitespace and trim edges. Default: true */
  normalizeWhitespace?: boolean;
  /** Fold Latin characters to lowercase for case-insensitive search. Default: false */
  lowercase?: boolean;
}

export interface NormalizedTextPair {
  /** Original unaltered string safe for UI display and provenance. */
  displayText: string;
  /** Normalized string intended strictly for search, indexing, and matching. */
  searchText: string;
}

/**
 * Safely applies Unicode NFC normalization, returning an empty string for nullish input.
 */
export function normalizeUnicodeSafe(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  return typeof input.normalize === 'function' ? input.normalize('NFC') : input;
}

/**
 * Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to standard ASCII digits (0-9).
 */
export function normalizeDigitsToAscii(input: string): string {
  let result = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charAt(i);
    const persianIndex = PERSIAN_DIGITS.indexOf(ch);
    if (persianIndex !== -1) {
      result += String(persianIndex);
      continue;
    }
    const arabicIndex = ARABIC_INDIC_DIGITS.indexOf(ch);
    if (arabicIndex !== -1) {
      result += String(arabicIndex);
      continue;
    }
    result += ch;
  }
  return result;
}

/**
 * Normalizes Arabic Yeh/Kaf characters to their canonical Persian forms.
 */
export function normalizeArabicLetters(
  input: string,
  options: {normalizeYeh?: boolean; normalizeKaf?: boolean} = {},
): string {
  const normalizeYeh = options.normalizeYeh ?? true;
  const normalizeKaf = options.normalizeKaf ?? true;
  let result = '';

  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charAt(i);
    if (!normalizeYeh && (ch === '\u064A' || ch === '\u0649' || ch === '\u0626' || ch === '\u06D2')) {
      result += ch;
      continue;
    }
    if (!normalizeKaf && (ch === '\u0643' || ch === '\u06AA')) {
      result += ch;
      continue;
    }
    result += ARABIC_TO_PERSIAN_CHAR_MAP[ch] ?? ch;
  }

  return result;
}

/**
 * Normalizes Persian text for search/indexing without mutating the original display string.
 */
export function normalizePersianForSearch(
  input: string,
  options: PersianNormalizationOptions = {},
): string {
  const {
    normalizeYeh = true,
    normalizeKaf = true,
    normalizeDigits = true,
    stripDiacritics = true,
    stripDirectionalMarks = true,
    halfSpaceMode = 'space',
    normalizeWhitespace = true,
    lowercase = false,
  } = options;

  let text = normalizeUnicodeSafe(input);

  if (stripDirectionalMarks) {
    text = text.replace(DIRECTIONAL_MARKS_REGEX, '');
  }

  if (stripDiacritics) {
    text = text.replace(DIACRITICS_AND_TATWEEL_REGEX, '');
  }

  text = normalizeArabicLetters(text, {normalizeYeh, normalizeKaf});

  if (normalizeDigits) {
    text = normalizeDigitsToAscii(text);
  }

  // Handle Persian half-space (ZWNJ)
  if (halfSpaceMode === 'space') {
    text = text.replaceAll(ZWNJ, ' ');
  } else if (halfSpaceMode === 'remove') {
    text = text.replaceAll(ZWNJ, '');
  } else {
    // Collapse repeated ZWNJ when preserving half-spaces
    text = text.replace(/\u200C+/g, ZWNJ).replace(/\s*\u200C\s*/g, ZWNJ);
  }

  // Replace non-breaking spaces with standard space
  text = text.replace(/[\u00A0\u202F]/g, ' ');

  if (normalizeWhitespace) {
    text = text.replace(MULTIPLE_SPACES_REGEX, ' ').trim();
  }

  if (lowercase) {
    text = text.toLowerCase();
  }

  return text;
}

/**
 * Creates an immutable pair keeping original display text strictly separated
 * from normalized search text.
 */
export function createNormalizedTextPair(
  originalText: string,
  options?: PersianNormalizationOptions,
): NormalizedTextPair {
  return {
    displayText: originalText,
    searchText: normalizePersianForSearch(originalText, {
      ...options,
      lowercase: options?.lowercase ?? true,
    }),
  };
}
