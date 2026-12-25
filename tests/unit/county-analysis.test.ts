import fs from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {
  analyzeCountyCategories,
  exportCountiesToCsv,
} from '@/modules/counties/countyAnalysis';
import type {CountyStatsDataset} from '@/services/openDataCatalog';

const PUBLIC_DATA = path.resolve(import.meta.dirname, '../../public/data');

describe('County (ADM2) boundaries, percentages & scarcity analysis', () => {
  it('bundles all 429 real OCHA COD-AB Iran county polygons', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(PUBLIC_DATA, 'ir-counties-boundaries.json'), 'utf-8'),
    ) as {features: Array<{properties: {id: string; provinceId: string; nameFa: string}}>};
    expect(raw.features).toHaveLength(429);
    const ids = new Set(raw.features.map((f) => f.properties.id));
    expect(ids.size).toBe(429);
    expect(raw.features.every((f) => f.properties.provinceId.startsWith('ir-'))).toBe(true);
  });

  it('validates county-stats.json sums, percentages, and zero-NaN consistency', () => {
    const stats = JSON.parse(
      fs.readFileSync(path.join(PUBLIC_DATA, 'catalog/county-stats.json'), 'utf-8'),
    ) as CountyStatsDataset;

    expect(stats.totalCounties).toBe(429);
    expect(stats.counties).toHaveLength(429);
    expect(stats.categoryIds).toHaveLength(10);

    const sumTotals = stats.counties.reduce((acc, c) => acc + c.total, 0);
    expect(sumTotals).toBe(stats.totalClassifiedPois);
    expect(stats.totalClassifiedPois).toBeGreaterThan(100000);

    const nationalPctSum = Object.values(stats.nationalBaseline).reduce(
      (acc, v) => acc + v.sharePct,
      0,
    );
    expect(nationalPctSum).toBeGreaterThan(99.5);
    expect(nationalPctSum).toBeLessThan(100.5);

    const landeh = stats.counties.find((c) => c.nameFa === 'لنده');
    expect(landeh).toBeDefined();
    expect(landeh!.missingCount).toBeGreaterThan(0);
  });

  it('classifies NOT_IN_OSM, SCARCE, and PRESENT cleanly and exports UTF-8 BOM CSV', () => {
    const mockStats: Pick<CountyStatsDataset, 'categoryIds' | 'nationalBaseline'> = {
      categoryIds: ['shopping-and-retail', 'healthcare', 'accommodation'],
      nationalBaseline: {
        'shopping-and-retail': {count: 400, sharePct: 40},
        healthcare: {count: 400, sharePct: 40},
        accommodation: {count: 200, sharePct: 20},
      },
    };
    const county = {
      id: 'TEST001',
      nameFa: 'نمونه',
      fullNameFa: 'شهرستان نمونه',
      nameEn: 'Sample',
      provinceId: 'ir-tehran',
      areaSqKm: 100,
      total: 100,
      provinceSharePct: 50,
      nationalSharePct: 1,
      densityPer100SqKm: 100,
      missingCount: 1,
      scarceCount: 1,
      categories: {
        'shopping-and-retail': 95,
        healthcare: 5,
        accommodation: 0,
      },
    };

    const result = analyzeCountyCategories(county, mockStats);
    expect(result.find((r) => r.categoryId === 'shopping-and-retail')?.status).toBe('PRESENT');
    expect(result.find((r) => r.categoryId === 'healthcare')?.status).toBe('SCARCE');
    expect(result.find((r) => r.categoryId === 'accommodation')?.status).toBe('NOT_IN_OSM');

    const csv = exportCountiesToCsv([county], mockStats.categoryIds, () => 'تهران');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('shopping-and-retail_pct');
    expect(csv).toContain('95');
  });
});
