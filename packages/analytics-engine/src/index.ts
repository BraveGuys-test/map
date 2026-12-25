import type {
  BusinessRecord,
  DataSourceMetadata,
  GeographicAnalysisResult,
} from '@packages/business-schema/src/index';
import {listCategoryGroups} from '@packages/category-registry/src/index';
import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {
  haversineDistanceKm,
  isCoordinateWithinBounds,
  listIranProvinces,
  type GeoCoordinate,
} from '@packages/geo-engine/src/index';
import {DataIntegrityStatus} from '@packages/shared/src/index';

export type AnalysisCapabilityId =
  | 'coverage'
  | 'competitors'
  | 'market_gaps'
  | 'opportunities'
  | 'scenarios'
  | 'comparison';

export interface AnalysisCapabilitySpec {
  id: AnalysisCapabilityId;
  status: DataIntegrityStatus;
  implementedInPhase0: false;
}

export function createUnavailableAnalysisResult(
  analysisId: string,
  countryCode: string,
  status: DataIntegrityStatus = DataIntegrityStatus.SOURCE_UNAVAILABLE,
): GeographicAnalysisResult {
  return {
    analysisId,
    countryCode,
    regionId: null,
    integrityStatus: status,
    summary: {
      fa: 'هیچ داده واقعی برای انجام این تحلیل بارگذاری نشده است.',
      en: 'No verified dataset is loaded to compute this analysis.',
    },
    sourcesConsulted: [],
    generatedAtIso: new Date().toISOString(),
    payload: null,
  };
}

export function listPlannedCapabilities(): readonly AnalysisCapabilitySpec[] {
  const ids: readonly AnalysisCapabilityId[] = [
    'coverage',
    'competitors',
    'market_gaps',
    'opportunities',
    'scenarios',
    'comparison',
  ];

  return ids.map((id) => ({
    id,
    status: DataIntegrityStatus.SOURCE_UNAVAILABLE,
    implementedInPhase0: false,
  }));
}

function collectUniqueSources(records: readonly BusinessRecord[]): DataSourceMetadata[] {
  const map = new Map<string, DataSourceMetadata>();
  for (const rec of records) {
    for (const prov of rec.provenance) {
      if (!map.has(prov.sourceId)) {
        map.set(prov.sourceId, prov);
      }
    }
  }
  return Array.from(map.values());
}

export interface CoverageReportPayload {
  totalRecords: number;
  withCoordinates: number;
  withinIranBounds: number;
  withAddress: number;
  withCategory: number;
  withAlternateName: number;
  withRegion: number;
  coordinateRate: number;
  addressRate: number;
  confidenceBreakdown: Record<'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN', number>;
  uniqueSourceCount: number;
  earliestRetrievedIso: string | null;
  latestRetrievedIso: string | null;
  categoryCounts: {groupId: string; count: number}[];
  provinceCounts: {provinceId: string; count: number}[];
}

/**
 * Computes real data quality and spatial coverage diagnostics from loaded records.
 */
export function computeCoverageAnalysis(
  records: readonly BusinessRecord[],
): GeographicAnalysisResult & {payload: CoverageReportPayload | null} {
  const country = getDefaultCountryConfig();
  if (records.length === 0) {
    return {
      ...createUnavailableAnalysisResult('coverage', country.code, DataIntegrityStatus.SOURCE_UNAVAILABLE),
      payload: null,
    };
  }

  let withCoordinates = 0;
  let withinIranBounds = 0;
  let withAddress = 0;
  let withCategory = 0;
  let withAlternateName = 0;
  let withRegion = 0;
  const confidenceBreakdown = {HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0};
  const categoryMap = new Map<string, number>();
  const provinceMap = new Map<string, number>();
  const retrievedTimes: string[] = [];

  for (const rec of records) {
    if (rec.coordinates) {
      withCoordinates += 1;
      if (isCoordinateWithinBounds(rec.coordinates, country.boundingBox)) {
        withinIranBounds += 1;
      }
    }
    if (rec.address) withAddress += 1;
    if (rec.categories.length > 0 && rec.categories[0]?.rawSourceTag) withCategory += 1;
    if (rec.alternateName) withAlternateName += 1;
    if (rec.regionIds.length > 0) {
      withRegion += 1;
      const pid = rec.regionIds[0]!;
      provinceMap.set(pid, (provinceMap.get(pid) ?? 0) + 1);
    }
    const gid = rec.categories[0]?.groupId ?? 'professional-services';
    categoryMap.set(gid, (categoryMap.get(gid) ?? 0) + 1);
    confidenceBreakdown[rec.confidence.level] += 1;
    if (rec.provenance[0]?.retrievedAtIso) {
      retrievedTimes.push(rec.provenance[0].retrievedAtIso);
    }
  }

  retrievedTimes.sort();
  const sources = collectUniqueSources(records);
  const total = records.length;

  return {
    analysisId: 'coverage',
    countryCode: country.code,
    regionId: null,
    integrityStatus: DataIntegrityStatus.FOUND,
    summary: {
      fa: `تحلیل پوشش و کیفیت بر اساس ${total} رکورد بارگذاری‌شده انجام شد.`,
      en: `Coverage and quality audit computed across ${total} loaded records.`,
    },
    sourcesConsulted: sources,
    generatedAtIso: new Date().toISOString(),
    payload: {
      totalRecords: total,
      withCoordinates,
      withinIranBounds,
      withAddress,
      withCategory,
      withAlternateName,
      withRegion,
      coordinateRate: Number(((withCoordinates / total) * 100).toFixed(1)),
      addressRate: Number(((withAddress / total) * 100).toFixed(1)),
      confidenceBreakdown,
      uniqueSourceCount: sources.length,
      earliestRetrievedIso: retrievedTimes[0] ?? null,
      latestRetrievedIso: retrievedTimes[retrievedTimes.length - 1] ?? null,
      categoryCounts: Array.from(categoryMap.entries())
        .map(([groupId, count]) => ({groupId, count}))
        .sort((a, b) => b.count - a.count),
      provinceCounts: Array.from(provinceMap.entries())
        .map(([provinceId, count]) => ({provinceId, count}))
        .sort((a, b) => b.count - a.count),
    },
  };
}

export interface CompetitorRingResult {
  radiusKm: number;
  count: number;
  densityPerSqKm: number;
}

export interface CompetitorNeighbor {
  recordId: string;
  nameDisplay: string;
  categoryGroupId: string;
  distanceKm: number;
}

export interface CompetitorAnalysisPayload {
  target: GeoCoordinate;
  radiusKm: number;
  categoryFilter: string | null;
  geocodedInScope: number;
  competitorsInRadius: number;
  densityPerSqKm: number;
  nearestDistanceKm: number | null;
  rings: CompetitorRingResult[];
  nearestNeighbors: CompetitorNeighbor[];
}

/**
 * Computes Haversine-based competitor proximity and density around a target coordinate.
 */
export function computeCompetitorAnalysis(
  records: readonly BusinessRecord[],
  target: GeoCoordinate,
  radiusKm: number,
  categoryFilter: string | null = null,
): GeographicAnalysisResult & {payload: CompetitorAnalysisPayload | null} {
  const country = getDefaultCountryConfig();
  if (records.length === 0) {
    return {
      ...createUnavailableAnalysisResult('competitors', country.code, DataIntegrityStatus.SOURCE_UNAVAILABLE),
      payload: null,
    };
  }

  const scoped = records.filter((rec) => {
    if (!rec.coordinates) return false;
    if (categoryFilter && rec.categories[0]?.groupId !== categoryFilter) return false;
    return true;
  });

  if (scoped.length === 0) {
    return {
      ...createUnavailableAnalysisResult('competitors', country.code, DataIntegrityStatus.INSUFFICIENT_DATA),
      payload: null,
    };
  }

  const withDistances: CompetitorNeighbor[] = scoped
    .map((rec) => ({
      recordId: rec.id,
      nameDisplay: rec.name.displayText,
      categoryGroupId: rec.categories[0]?.groupId ?? 'professional-services',
      distanceKm: Number(haversineDistanceKm(target, rec.coordinates!).toFixed(3)),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const safeRadius = Math.max(0.1, radiusKm);
  const inRadius = withDistances.filter((item) => item.distanceKm <= safeRadius);
  const areaSqKm = Math.PI * safeRadius * safeRadius;

  const ringRadii = [0.5, 1, 3, 5, 10];
  const rings: CompetitorRingResult[] = ringRadii.map((r) => {
    const count = withDistances.filter((item) => item.distanceKm <= r).length;
    return {
      radiusKm: r,
      count,
      densityPerSqKm: Number((count / (Math.PI * r * r)).toFixed(4)),
    };
  });

  return {
    analysisId: 'competitors',
    countryCode: country.code,
    regionId: null,
    integrityStatus:
      inRadius.length > 0 ? DataIntegrityStatus.FOUND : DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA,
    summary: {
      fa:
        inRadius.length > 0
          ? `${inRadius.length} رکورد منطبق در شعاع ${safeRadius} کیلومتری یافت شد.`
          : `در داده‌های موجود، رکورد منطبقی در شعاع ${safeRadius} کیلومتری ثبت نشده است.`,
      en:
        inRadius.length > 0
          ? `${inRadius.length} matching records found within ${safeRadius} km.`
          : `No matching records found within ${safeRadius} km in available data.`,
    },
    sourcesConsulted: collectUniqueSources(scoped),
    generatedAtIso: new Date().toISOString(),
    payload: {
      target,
      radiusKm: safeRadius,
      categoryFilter,
      geocodedInScope: scoped.length,
      competitorsInRadius: inRadius.length,
      densityPerSqKm: Number((inRadius.length / areaSqKm).toFixed(4)),
      nearestDistanceKm: withDistances[0]?.distanceKm ?? null,
      rings,
      nearestNeighbors: withDistances.slice(0, 12),
    },
  };
}

export interface MarketGapEntry {
  provinceId: string;
  observedCount: number;
  expectedEqualShare: number;
  gapRatio: number;
  caveat: 'LOW_SAMPLE_WARNING' | 'COVERAGE_DEPENDENT';
}

export interface MarketGapPayload {
  categoryFilter: string | null;
  totalInCategory: number;
  activeProvincesCount: number;
  entries: MarketGapEntry[];
}

/**
 * Flags provinces with lower relative presence in loaded data, always attaching coverage caveats.
 */
export function computeMarketGaps(
  records: readonly BusinessRecord[],
  categoryFilter: string | null = null,
): GeographicAnalysisResult & {payload: MarketGapPayload | null} {
  const country = getDefaultCountryConfig();
  if (records.length === 0) {
    return {
      ...createUnavailableAnalysisResult('market_gaps', country.code, DataIntegrityStatus.SOURCE_UNAVAILABLE),
      payload: null,
    };
  }

  const scoped = records.filter((rec) =>
    categoryFilter ? rec.categories[0]?.groupId === categoryFilter : true,
  );

  if (scoped.length < 3) {
    return {
      ...createUnavailableAnalysisResult('market_gaps', country.code, DataIntegrityStatus.INSUFFICIENT_DATA),
      payload: null,
    };
  }

  const counts = new Map<string, number>();
  for (const rec of scoped) {
    const pid = rec.regionIds[0];
    if (!pid) continue;
    counts.set(pid, (counts.get(pid) ?? 0) + 1);
  }

  const activeProvinces = Array.from(counts.keys());
  if (activeProvinces.length < 2) {
    return {
      ...createUnavailableAnalysisResult('market_gaps', country.code, DataIntegrityStatus.INSUFFICIENT_DATA),
      payload: null,
    };
  }

  const expectedEqualShare = scoped.length / activeProvinces.length;
  const entries: MarketGapEntry[] = activeProvinces
    .map((provinceId) => {
      const observedCount = counts.get(provinceId) ?? 0;
      return {
        provinceId,
        observedCount,
        expectedEqualShare: Number(expectedEqualShare.toFixed(1)),
        gapRatio: Number((1 - observedCount / expectedEqualShare).toFixed(2)),
        caveat: (observedCount < 3 ? 'LOW_SAMPLE_WARNING' : 'COVERAGE_DEPENDENT') as
          | 'LOW_SAMPLE_WARNING'
          | 'COVERAGE_DEPENDENT',
      };
    })
    .sort((a, b) => b.gapRatio - a.gapRatio);

  return {
    analysisId: 'market_gaps',
    countryCode: country.code,
    regionId: null,
    integrityStatus: DataIntegrityStatus.FOUND,
    summary: {
      fa: `مقایسه نسبی حضور در ${activeProvinces.length} استان دارای داده انجام شد (همراه با هشدار پوشش داده).`,
      en: `Relative gap comparison computed across ${activeProvinces.length} represented provinces (with coverage caveat).`,
    },
    sourcesConsulted: collectUniqueSources(scoped),
    generatedAtIso: new Date().toISOString(),
    payload: {
      categoryFilter,
      totalInCategory: scoped.length,
      activeProvincesCount: activeProvinces.length,
      entries,
    },
  };
}

export interface OpportunityWeights {
  competitionDistanceWeight: number;
  lowDensityWeight: number;
  dataConfidenceWeight: number;
}

export interface OpportunitySiteResult {
  id: string;
  label: string;
  coordinates: GeoCoordinate;
  totalScore: number;
  distanceFactor: number;
  densityFactor: number;
  confidenceFactor: number;
  competitorsInRadius: number;
  nearestDistanceKm: number | null;
  integrityNote: DataIntegrityStatus;
}

export interface OpportunityScoringPayload {
  radiusKm: number;
  categoryFilter: string | null;
  normalizedWeights: OpportunityWeights;
  sites: OpportunitySiteResult[];
}

/**
 * Transparent, explainable opportunity scoring derived strictly from loaded geocoded records.
 * Returns INSUFFICIENT_DATA if fewer than 3 geocoded records are available.
 */
export function computeOpportunityScores(
  records: readonly BusinessRecord[],
  candidates: readonly {id: string; label: string; coordinates: GeoCoordinate}[],
  radiusKm: number,
  weights: OpportunityWeights,
  categoryFilter: string | null = null,
): GeographicAnalysisResult & {payload: OpportunityScoringPayload | null} {
  const country = getDefaultCountryConfig();
  if (records.length === 0) {
    return {
      ...createUnavailableAnalysisResult('opportunities', country.code, DataIntegrityStatus.SOURCE_UNAVAILABLE),
      payload: null,
    };
  }

  const geocoded = records.filter(
    (rec) =>
      rec.coordinates !== null &&
      (!categoryFilter || rec.categories[0]?.groupId === categoryFilter),
  );

  if (geocoded.length < 3 || candidates.length === 0) {
    return {
      ...createUnavailableAnalysisResult('opportunities', country.code, DataIntegrityStatus.INSUFFICIENT_DATA),
      payload: null,
    };
  }

  const wSum =
    Math.max(0, weights.competitionDistanceWeight) +
    Math.max(0, weights.lowDensityWeight) +
    Math.max(0, weights.dataConfidenceWeight);
  const normWeights: OpportunityWeights =
    wSum > 0
      ? {
          competitionDistanceWeight: Math.max(0, weights.competitionDistanceWeight) / wSum,
          lowDensityWeight: Math.max(0, weights.lowDensityWeight) / wSum,
          dataConfidenceWeight: Math.max(0, weights.dataConfidenceWeight) / wSum,
        }
      : {
          competitionDistanceWeight: 0.4,
          lowDensityWeight: 0.4,
          dataConfidenceWeight: 0.2,
        };

  const safeRadius = Math.max(0.2, radiusKm);
  const rawAvgConfidence =
    geocoded.reduce((sum, rec) => sum + (rec.confidence.score ?? 0.3), 0) / geocoded.length;

  const sites: OpportunitySiteResult[] = candidates.map((cand) => {
    const distances = geocoded
      .map((rec) => haversineDistanceKm(cand.coordinates, rec.coordinates!))
      .sort((a, b) => a - b);
    const inRadius = distances.filter((d) => d <= safeRadius);
    const nearest = distances[0] ?? null;

    // Transparent 0-100 sub-factors
    const distanceFactor = nearest === null ? 0 : Math.min(100, (nearest / (safeRadius * 1.5)) * 100);
    const densityFactor = Math.max(0, 100 - Math.min(100, (inRadius.length / Math.max(1, geocoded.length * 0.4)) * 100));
    const confidenceFactor = Math.min(100, rawAvgConfidence * 100);

    const totalScore =
      distanceFactor * normWeights.competitionDistanceWeight +
      densityFactor * normWeights.lowDensityWeight +
      confidenceFactor * normWeights.dataConfidenceWeight;

    return {
      id: cand.id,
      label: cand.label,
      coordinates: cand.coordinates,
      totalScore: Number(totalScore.toFixed(1)),
      distanceFactor: Number(distanceFactor.toFixed(1)),
      densityFactor: Number(densityFactor.toFixed(1)),
      confidenceFactor: Number(confidenceFactor.toFixed(1)),
      competitorsInRadius: inRadius.length,
      nearestDistanceKm: nearest !== null ? Number(nearest.toFixed(2)) : null,
      integrityNote:
        inRadius.length > 0 ? DataIntegrityStatus.FOUND : DataIntegrityStatus.NOT_FOUND_IN_AVAILABLE_DATA,
    };
  });

  sites.sort((a, b) => b.totalScore - a.totalScore);

  return {
    analysisId: 'opportunities',
    countryCode: country.code,
    regionId: null,
    integrityStatus: DataIntegrityStatus.FOUND,
    summary: {
      fa: `امتیازدهی شفاف برای ${sites.length} نقطه کاندید با ${geocoded.length} رکورد دارای مختصات محاسبه شد.`,
      en: `Explainable opportunity score computed for ${sites.length} candidate sites from ${geocoded.length} geocoded records.`,
    },
    sourcesConsulted: collectUniqueSources(geocoded),
    generatedAtIso: new Date().toISOString(),
    payload: {
      radiusKm: safeRadius,
      categoryFilter,
      normalizedWeights: normWeights,
      sites,
    },
  };
}

export interface ComparisonMatrixRow {
  id: string;
  labelFa: string;
  labelEn: string;
  recordCount: number;
  geocodedCount: number;
  addressCount: number;
  avgConfidence: number | null;
}

/**
 * Compares provinces or business categories side by side strictly on loaded records.
 */
export function computeComparisonMatrix(
  records: readonly BusinessRecord[],
  dimension: 'province' | 'category',
): GeographicAnalysisResult & {payload: ComparisonMatrixRow[] | null} {
  const country = getDefaultCountryConfig();
  if (records.length === 0) {
    return {
      ...createUnavailableAnalysisResult('comparison', country.code, DataIntegrityStatus.SOURCE_UNAVAILABLE),
      payload: null,
    };
  }

  const rows: ComparisonMatrixRow[] = [];

  if (dimension === 'category') {
    const groups = listCategoryGroups();
    for (const group of groups) {
      const matched = records.filter((rec) => rec.categories[0]?.groupId === group.id);
      if (matched.length === 0) continue;
      const scores = matched.map((r) => r.confidence.score).filter((s): s is number => s !== null);
      rows.push({
        id: group.id,
        labelFa: group.name.fa,
        labelEn: group.name.en,
        recordCount: matched.length,
        geocodedCount: matched.filter((r) => r.coordinates !== null).length,
        addressCount: matched.filter((r) => r.address !== null).length,
        avgConfidence:
          scores.length > 0
            ? Number(((scores.reduce((a, b) => a + b, 0) / scores.length) * 100).toFixed(0))
            : null,
      });
    }
  } else {
    const provinces = listIranProvinces();
    for (const prov of provinces) {
      const matched = records.filter((rec) => rec.regionIds[0] === prov.id);
      if (matched.length === 0) continue;
      const scores = matched.map((r) => r.confidence.score).filter((s): s is number => s !== null);
      rows.push({
        id: prov.id,
        labelFa: prov.name.fa,
        labelEn: prov.name.en,
        recordCount: matched.length,
        geocodedCount: matched.filter((r) => r.coordinates !== null).length,
        addressCount: matched.filter((r) => r.address !== null).length,
        avgConfidence:
          scores.length > 0
            ? Number(((scores.reduce((a, b) => a + b, 0) / scores.length) * 100).toFixed(0))
            : null,
      });
    }
  }

  rows.sort((a, b) => b.recordCount - a.recordCount);

  return {
    analysisId: 'comparison',
    countryCode: country.code,
    regionId: null,
    integrityStatus: rows.length > 0 ? DataIntegrityStatus.FOUND : DataIntegrityStatus.INSUFFICIENT_DATA,
    summary: {
      fa: `ماتریس مقایسه بر اساس ${dimension === 'category' ? 'دسته‌بندی' : 'استان'} با ${rows.length} ردیف دارای داده.`,
      en: `Comparison matrix by ${dimension} with ${rows.length} populated rows.`,
    },
    sourcesConsulted: collectUniqueSources(records),
    generatedAtIso: new Date().toISOString(),
    payload: rows,
  };
}
