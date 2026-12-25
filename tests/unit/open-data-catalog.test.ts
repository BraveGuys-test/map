import fs from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {ImportedDatasetSchema} from '@packages/business-schema/src/index';
import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {isCoordinateWithinBounds} from '@packages/geo-engine/src/index';

const PUBLIC_DATA = path.resolve(import.meta.dirname, '../../public/data');
const CATALOG_DIR = path.join(PUBLIC_DATA, 'catalog');

describe('Verified HOTOSM/HDX Iran open data catalog integrity', () => {
  it('bundles all 31 real OSM Iran province polygons', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(PUBLIC_DATA, 'ir-provinces-boundaries.json'), 'utf-8'),
    ) as {features: Array<{properties: {id: string; nameFa: string; nameEn: string}}>};
    expect(raw.features).toHaveLength(31);
    const ids = new Set(raw.features.map((f) => f.properties.id));
    expect(ids.size).toBe(31);
    expect(ids.has('ir-tehran')).toBe(true);
    expect(ids.has('ir-isfahan')).toBe(true);
    expect(ids.has('ir-sistan-baluchestan')).toBe(true);
  });

  it('validates every catalog dataset JSON strictly against ImportedDatasetSchema and Iran bounds', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(CATALOG_DIR, 'manifest.json'), 'utf-8'),
    ) as {
      totalBundledRecords: number;
      datasets: Array<{id: string; file: string; bundledRecordCount: number}>;
    };
    const ir = getDefaultCountryConfig();
    let totalCount = 0;

    expect(manifest.datasets.length).toBeGreaterThanOrEqual(6);

    for (const meta of manifest.datasets) {
      const filePath = path.join(CATALOG_DIR, `${meta.id}.json`);
      const parsedJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const validated = ImportedDatasetSchema.parse(parsedJson);

      expect(validated.records).toHaveLength(meta.bundledRecordCount);
      expect(validated.metadata.license).toContain('ODbL');
      expect(validated.metadata.attributionText).toContain('OpenStreetMap');

      for (const rec of validated.records) {
        expect(rec.countryCode).toBe('IR');
        expect(rec.provenance[0]?.sourceRecordId).toBeTruthy();
        if (rec.coordinates) {
          expect(isCoordinateWithinBounds(rec.coordinates, ir.boundingBox)).toBe(true);
        }
      }
      totalCount += validated.records.length;
    }

    expect(totalCount).toBe(manifest.totalBundledRecords);
    expect(totalCount).toBeGreaterThan(2000);
  });

  it('includes full national OSM census totals across all 31 provinces and 10 category groups', () => {
    const stats = JSON.parse(
      fs.readFileSync(path.join(CATALOG_DIR, 'national-stats.json'), 'utf-8'),
    ) as {
      namedFeatureTotal: number;
      byCategory: Record<string, number>;
      byProvince: Record<string, number>;
    };
    expect(stats.namedFeatureTotal).toBeGreaterThan(100000);
    expect(Object.keys(stats.byProvince)).toHaveLength(31);
    expect(Object.keys(stats.byCategory)).toHaveLength(10);
  });
});
