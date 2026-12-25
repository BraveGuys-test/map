import {describe, expect, it} from 'vitest';
import {
  createNormalizedTextPair,
  normalizeArabicLetters,
  normalizeDigitsToAscii,
  normalizePersianForSearch,
  normalizeUnicodeSafe,
} from '@packages/data-normalizer/src/index';

describe('Persian text normalization utilities', () => {
  it('normalizes Arabic Yeh variants to Persian Yeh', () => {
    expect(normalizeArabicLetters('فناوري و موسيقى')).toBe('فناوری و موسیقی');
  });

  it('normalizes Arabic Kaf variants to Persian Kaf', () => {
    expect(normalizeArabicLetters('شركت و كتاب')).toBe('شرکت و کتاب');
  });

  it('normalizes Persian and Arabic-Indic digits to ASCII digits', () => {
    expect(normalizeDigitsToAscii('پلاک ۱۲۳ واحد ٤٥٦')).toBe('پلاک 123 واحد 456');
  });

  it('supports ZWNJ half-space modes: space, preserve, and remove', () => {
    const sample = 'کسب\u200cوکارهای فروشگاه\u200cها';
    expect(normalizePersianForSearch(sample, {halfSpaceMode: 'space'})).toBe(
      'کسب وکارهای فروشگاه ها',
    );
    expect(normalizePersianForSearch(sample, {halfSpaceMode: 'preserve'})).toBe(
      'کسب\u200cوکارهای فروشگاه\u200cها',
    );
    expect(normalizePersianForSearch(sample, {halfSpaceMode: 'remove'})).toBe(
      'کسبوکارهای فروشگاهها',
    );
  });

  it('strips Arabic diacritics, tatweel, and invisible directional marks', () => {
    const dirty = '\u200Fرِستورانِ سُنّـــتی\u200E';
    expect(normalizePersianForSearch(dirty)).toBe('رستوران سنتی');
  });

  it('collapses extra whitespace, non-breaking spaces, and trims edges', () => {
    expect(normalizePersianForSearch('  خیابان\u00A0\u00A0ولیعصر   تهران \n ')).toBe(
      'خیابان ولیعصر تهران',
    );
  });

  it('safely applies Unicode NFC normalization', () => {
    const decomposed = 'Cafe\u0301';
    expect(normalizeUnicodeSafe(decomposed)).toBe('Café');
  });

  it('preserves original displayText separately from normalized searchText', () => {
    const raw = '  شركت فناوري پارس - پلاک ۱۲  ';
    const pair = createNormalizedTextPair(raw);
    expect(pair.displayText).toBe(raw);
    expect(pair.searchText).toBe('شرکت فناوری پارس - پلاک 12');
    expect(pair.displayText).not.toBe(pair.searchText);
  });
});
