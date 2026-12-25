import {describe, expect, it} from 'vitest';
import {
  getCountryConfig,
  getDefaultCountryConfig,
  listConfiguredCountries,
  resolveCountryDirection,
} from '@packages/country-config/src/index';
import {getBoundaryAvailability, isCoordinateWithinBounds} from '@packages/geo-engine/src/index';
import {
  createDisabledProviderAdapter,
  listCandidateSources,
} from '@packages/provider-contracts/src/index';
import {DataIntegrityStatus, formatDisplayDate} from '@packages/shared/src/index';

describe('Iran country configuration and contracts', () => {
  it('configures Iran (IR) as the sole Phase 0 country', () => {
    const countries = listConfiguredCountries();
    expect(countries).toHaveLength(1);
    const ir = getDefaultCountryConfig();
    expect(ir.code).toBe('IR');
    expect(ir.name.en).toBe('Iran');
    expect(ir.name.fa).toBe('ایران');
    expect(ir.defaultLocale).toBe('fa-IR');
    expect(ir.secondaryLocale).toBe('en');
    expect(ir.timeZone).toBe('Asia/Tehran');
    expect(ir.displayCalendar).toBe('jalali');
    expect(ir.internalDateFormat).toBe('ISO_8601');
  });

  it('resolves RTL for fa-IR and LTR for en', () => {
    const ir = getCountryConfig('ir');
    expect(ir).toBeDefined();
    expect(resolveCountryDirection(ir!, 'fa-IR')).toBe('rtl');
    expect(resolveCountryDirection(ir!, 'en')).toBe('ltr');
  });

  it('formats ISO 8601 dates to Jalali in fa-IR and Gregorian in en', () => {
    const iso = '2026-03-21T08:00:00.000Z';
    const faDate = formatDisplayDate(iso, {locale: 'fa-IR', timeZone: 'Asia/Tehran'});
    const enDate = formatDisplayDate(iso, {locale: 'en', timeZone: 'Asia/Tehran'});
    expect(faDate).toContain('فروردین');
    expect(enDate).toContain('March');
  });

  it('validates coordinates against Iran configured bounding box', () => {
    const ir = getDefaultCountryConfig();
    expect(isCoordinateWithinBounds({latitude: 35.6892, longitude: 51.389}, ir.boundingBox)).toBe(
      true,
    );
    expect(isCoordinateWithinBounds({latitude: 48.8566, longitude: 2.3522}, ir.boundingBox)).toBe(
      false,
    );
  });

  it('reports local boundary reference availability and keeps external providers disabled', async () => {
    const ir = getDefaultCountryConfig();
    const availability = getBoundaryAvailability(ir);
    expect(availability.status).toBe(DataIntegrityStatus.FOUND);
    expect(availability.loadedLayerCount).toBe(2);

    const sources = listCandidateSources();
    expect(sources.length).toBe(5);
    const adapter = createDisabledProviderAdapter(sources[0]!);
    expect(adapter.isAvailable()).toBe(false);
    const res = await adapter.fetchBusinesses({countryCode: 'IR'});
    expect(res.status).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
    expect(res.records).toEqual([]);
    expect(res.metadata).toBeNull();
  });
});
