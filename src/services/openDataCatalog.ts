import type {ImportedDataset} from '@packages/business-schema/src/index';
import type {PolygonRings} from '@packages/geo-engine/src/index';

export interface OpenDataCatalogDatasetMeta {
  id: string;
  file: string;
  name: string;
  sourceId: string;
  providerName: string;
  hdxUrl: string;
  license: string;
  attribution: string;
  snapshotDate: string;
  rawFeatureCount: number;
  namedFeatureCount: number;
  bundledRecordCount: number;
  sizeBytes: number;
  note: {fa: string; en: string};
}

export interface OpenDataManifest {
  schemaVersion: string;
  generatedAtIso: string;
  snapshotDate: string;
  countryCode: string;
  license: string;
  attribution: string;
  totalBundledRecords: number;
  totalRawNamedPoisInSource: number;
  boundariesFile: string;
  nationalStatsFile: string;
  datasets: OpenDataCatalogDatasetMeta[];
}

export interface NationalOsmStats {
  source: string;
  hdxUrl: string;
  snapshotDate: string;
  license: string;
  attribution: string;
  rawFeatureTotal: number;
  namedFeatureTotal: number;
  byCategory: Record<string, number>;
  byProvince: Record<string, number>;
  byProvinceAndCategory: Record<string, Record<string, number>>;
  thematicExtracts: Record<string, {raw: number; named: number}>;
}

export interface ProvinceBoundaryFeature {
  id: string;
  isoCode: string;
  nameEn: string;
  nameFa: string;
  polygons: PolygonRings[];
}

export interface ProvinceBoundaryCollection {
  metadata: {
    source: string;
    repository: string;
    license: string;
    attribution: string;
    simplification: string;
    provinceCount: number;
  };
  features: ProvinceBoundaryFeature[];
}

export interface CountyBoundaryFeature {
  id: string;
  nameFa: string;
  nameEn: string;
  provinceId: string;
  areaSqKm: number;
  cx: number;
  cy: number;
  polygons: PolygonRings[];
}

export interface CountyBoundaryCollection {
  metadata: {
    source: string;
    hdxUrl: string;
    updated: string;
    license: string;
    attribution: string;
    simplification: string;
    countyCount: number;
  };
  features: CountyBoundaryFeature[];
}

export interface CountyStatRecord {
  id: string;
  nameFa: string;
  fullNameFa: string;
  nameEn: string;
  provinceId: string;
  areaSqKm: number;
  total: number;
  provinceSharePct: number;
  nationalSharePct: number;
  densityPer100SqKm: number;
  missingCount: number;
  scarceCount: number;
  categories: Record<string, number>;
}

export interface CountyStatsDataset {
  source: string;
  poiHdxUrl: string;
  boundaryHdxUrl: string;
  snapshotDate: string;
  boundaryUpdated: string;
  license: string;
  attribution: string;
  totalCounties: number;
  totalClassifiedPois: number;
  categoryIds: string[];
  nationalBaseline: Record<string, {count: number; sharePct: number}>;
  methodologyNote: {fa: string; en: string};
  counties: CountyStatRecord[];
}

function isBrowserRuntimeWithHttp(): boolean {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  return !ua.toLowerCase().includes('jsdom');
}

export async function fetchOpenDataManifest(): Promise<OpenDataManifest | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch('/data/catalog/manifest.json');
    if (!res.ok) return null;
    return (await res.json()) as OpenDataManifest;
  } catch {
    return null;
  }
}

export async function fetchNationalOsmStats(): Promise<NationalOsmStats | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch('/data/catalog/national-stats.json');
    if (!res.ok) return null;
    return (await res.json()) as NationalOsmStats;
  } catch {
    return null;
  }
}

export async function fetchProvinceBoundaries(): Promise<ProvinceBoundaryCollection | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch('/data/ir-provinces-boundaries.json');
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      metadata: ProvinceBoundaryCollection['metadata'];
      features: Array<{
        properties: {id: string; isoCode: string; nameEn: string; nameFa: string};
        geometry: {type: string; coordinates: PolygonRings[]};
      }>;
    };
    return {
      metadata: raw.metadata,
      features: raw.features.map((f) => ({
        id: f.properties.id,
        isoCode: f.properties.isoCode,
        nameEn: f.properties.nameEn,
        nameFa: f.properties.nameFa,
        polygons:
          f.geometry.type === 'MultiPolygon'
            ? f.geometry.coordinates
            : [f.geometry.coordinates as unknown as PolygonRings],
      })),
    };
  } catch {
    return null;
  }
}

export async function fetchCountyBoundaries(): Promise<CountyBoundaryCollection | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch('/data/ir-counties-boundaries.json');
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      metadata: CountyBoundaryCollection['metadata'];
      features: Array<{
        properties: {
          id: string;
          nameFa: string;
          nameEn: string;
          provinceId: string;
          areaSqKm: number;
          cx: number;
          cy: number;
        };
        geometry: {type: string; coordinates: PolygonRings[]};
      }>;
    };
    return {
      metadata: raw.metadata,
      features: raw.features.map((f) => ({
        ...f.properties,
        polygons:
          f.geometry.type === 'MultiPolygon'
            ? f.geometry.coordinates
            : [f.geometry.coordinates as unknown as PolygonRings],
      })),
    };
  } catch {
    return null;
  }
}

export async function fetchCountyStats(): Promise<CountyStatsDataset | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch('/data/catalog/county-stats.json');
    if (!res.ok) return null;
    return (await res.json()) as CountyStatsDataset;
  } catch {
    return null;
  }
}

export async function fetchCatalogDataset(
  meta: OpenDataCatalogDatasetMeta,
): Promise<ImportedDataset | null> {
  if (!isBrowserRuntimeWithHttp()) return null;
  try {
    const res = await fetch(meta.file);
    if (!res.ok) return null;
    return (await res.json()) as ImportedDataset;
  } catch {
    return null;
  }
}
