import type {CountyStatRecord, CountyStatsDataset} from '@/services/openDataCatalog';

export type CountyCategoryStatus = 'NOT_IN_OSM' | 'SCARCE' | 'PRESENT';

export interface CountyCategoryBreakdownItem {
  categoryId: string;
  count: number;
  sharePct: number;
  nationalSharePct: number;
  deltaPct: number;
  status: CountyCategoryStatus;
}

/**
 * Computes exact category counts, percentages, deltas vs national OSM share,
 * and scarcity classification for a single Iranian county.
 */
export function analyzeCountyCategories(
  county: CountyStatRecord,
  stats: Pick<CountyStatsDataset, 'categoryIds' | 'nationalBaseline'>,
): CountyCategoryBreakdownItem[] {
  return stats.categoryIds.map((categoryId) => {
    const count = county.categories[categoryId] ?? 0;
    const sharePct = county.total > 0 ? Number(((count / county.total) * 100).toFixed(2)) : 0;
    const nationalSharePct = stats.nationalBaseline[categoryId]?.sharePct ?? 0;
    const deltaPct = Number((sharePct - nationalSharePct).toFixed(2));

    let status: CountyCategoryStatus = 'PRESENT';
    if (count === 0) {
      status = 'NOT_IN_OSM';
    } else if (count <= 2 || sharePct < nationalSharePct * 0.45) {
      status = 'SCARCE';
    }

    return {
      categoryId,
      count,
      sharePct,
      nationalSharePct,
      deltaPct,
      status,
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

/**
 * Exports county statistics and per-category counts + percentages as UTF-8 BOM CSV.
 */
export function exportCountiesToCsv(
  counties: readonly CountyStatRecord[],
  categoryIds: readonly string[],
  provinceLabelLookup: (provinceId: string) => string,
): string {
  const header = [
    'county_id',
    'county_name_fa',
    'county_name_en',
    'province',
    'total_osm_pois',
    'province_share_pct',
    'national_share_pct',
    'density_per_100sqkm',
    'missing_categories_count',
    'scarce_categories_count',
    ...categoryIds.flatMap((cid) => [`${cid}_count`, `${cid}_pct`]),
  ];

  const rows = counties.map((c) => {
    const cells: Array<string | number> = [
      c.id,
      c.fullNameFa,
      c.nameEn,
      provinceLabelLookup(c.provinceId),
      c.total,
      c.provinceSharePct,
      c.nationalSharePct,
      c.densityPer100SqKm,
      c.missingCount,
      c.scarceCount,
    ];
    for (const cid of categoryIds) {
      const cnt = c.categories[cid] ?? 0;
      const pct = c.total > 0 ? Number(((cnt / c.total) * 100).toFixed(2)) : 0;
      cells.push(cnt, pct);
    }
    return cells.map(escapeCsvCell).join(',');
  });

  return '\uFEFF' + [header.join(','), ...rows].join('\n');
}
