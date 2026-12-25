import {describe, expect, it} from 'vitest';
import {
  computeComparisonMatrix,
  computeCompetitorAnalysis,
  computeCoverageAnalysis,
  computeMarketGaps,
  computeOpportunityScores,
} from '@packages/analytics-engine/src/index';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {
  createMercatorProjector,
  findNearestProvince,
  haversineDistanceKm,
  listIranProvinces,
} from '@packages/geo-engine/src/index';
import {DataIntegrityStatus} from '@packages/shared/src/index';

const makeRecord = (
  id: string,
  name: string,
  lat: number,
  lng: number,
  provinceId: string,
  groupId: string,
): BusinessRecord => ({
  id,
  countryCode: 'IR',
  name: {displayText: name, searchText: name},
  alternateName: null,
  address: {displayText: 'Test address', searchText: 'test address'},
  coordinates: {latitude: lat, longitude: lng},
  regionIds: [provinceId],
  categories: [{groupId, subcategoryId: null, rawSourceTag: groupId}],
  integrityStatus: DataIntegrityStatus.FOUND,
  confidence: {level: 'HIGH', score: 1, basis: 'fixture', evaluatedAtIso: '2026-01-01T00:00:00.000Z'},
  provenance: [
    {
      sourceId: 'fixture',
      providerName: 'Unit Test Fixture',
      license: 'CC0',
      attributionText: null,
      retrievedAtIso: '2026-01-01T00:00:00.000Z',
      sourceRecordId: id,
      datasetVersion: '1',
    },
  ],
  createdAtIso: '2026-01-01T00:00:00.000Z',
  updatedAtIso: '2026-01-01T00:00:00.000Z',
});

describe('Phase 2 & 3 geospatial and analytics engines', () => {
  it('loads all 31 Iranian province reference coordinates and finds nearest province', () => {
    expect(listIranProvinces()).toHaveLength(31);
    const nearest = findNearestProvince({latitude: 35.72, longitude: 51.41});
    expect(nearest.province.id).toBe('ir-tehran');
    expect(nearest.distanceKm).toBeLessThan(10);
  });

  it('computes realistic Haversine distance between Tehran and Isfahan', () => {
    const km = haversineDistanceKm(
      {latitude: 35.6892, longitude: 51.389},
      {latitude: 32.6546, longitude: 51.668},
    );
    expect(km).toBeGreaterThan(320);
    expect(km).toBeLessThan(360);
  });

  it('projects Iran with realistic Mercator aspect ratio and round-trips coordinates', () => {
    const ir = getDefaultCountryConfig();
    const proj = createMercatorProjector(ir.boundingBox, 920, 640, 32);
    const nw = proj.project(ir.boundingBox.minLng, ir.boundingBox.maxLat);
    const se = proj.project(ir.boundingBox.maxLng, ir.boundingBox.minLat);
    const ratio = (se.y - nw.y) / (se.x - nw.x);
    expect(ratio).toBeGreaterThan(0.75);
    expect(ratio).toBeLessThan(1.05);

    const tehran = proj.project(51.389, 35.6892);
    const back = proj.unproject(tehran.x, tehran.y);
    expect(back.latitude).toBeCloseTo(35.6892, 3);
    expect(back.longitude).toBeCloseTo(51.389, 3);
  });

  it('returns SOURCE_UNAVAILABLE on empty records across all engines', () => {
    expect(computeCoverageAnalysis([]).integrityStatus).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
    expect(
      computeCompetitorAnalysis([], {latitude: 35.68, longitude: 51.39}, 3).integrityStatus,
    ).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
    expect(computeMarketGaps([]).integrityStatus).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
    expect(
      computeOpportunityScores(
        [],
        [{id: 'a', label: 'A', coordinates: {latitude: 35.68, longitude: 51.39}}],
        3,
        {competitionDistanceWeight: 1, lowDensityWeight: 1, dataConfidenceWeight: 1},
      ).integrityStatus,
    ).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
  });

  it('computes coverage, competitor rings, market gaps, opportunity scoring, and comparison matrix', () => {
    const fixture: BusinessRecord[] = [
      makeRecord('1', 'Cafe A', 35.69, 51.39, 'ir-tehran', 'food-and-restaurants'),
      makeRecord('2', 'Cafe B', 35.7, 51.4, 'ir-tehran', 'food-and-restaurants'),
      makeRecord('3', 'Cafe C', 32.65, 51.67, 'ir-isfahan', 'food-and-restaurants'),
      makeRecord('4', 'Clinic D', 29.59, 52.58, 'ir-fars', 'healthcare'),
    ];

    const cov = computeCoverageAnalysis(fixture);
    expect(cov.integrityStatus).toBe(DataIntegrityStatus.FOUND);
    expect(cov.payload?.totalRecords).toBe(4);
    expect(cov.payload?.coordinateRate).toBe(100);

    const comp = computeCompetitorAnalysis(
      fixture,
      {latitude: 35.69, longitude: 51.39},
      5,
      'food-and-restaurants',
    );
    expect(comp.payload?.competitorsInRadius).toBe(2);

    const gaps = computeMarketGaps(fixture);
    expect(gaps.integrityStatus).toBe(DataIntegrityStatus.FOUND);
    expect(gaps.payload?.entries[0]?.caveat).toBe('LOW_SAMPLE_WARNING');

    const opp = computeOpportunityScores(
      fixture,
      [
        {id: 'teh', label: 'Tehran', coordinates: {latitude: 35.69, longitude: 51.39}},
        {id: 'mhd', label: 'Mashhad', coordinates: {latitude: 36.26, longitude: 59.61}},
      ],
      5,
      {competitionDistanceWeight: 50, lowDensityWeight: 50, dataConfidenceWeight: 0},
      'food-and-restaurants',
    );
    expect(opp.integrityStatus).toBe(DataIntegrityStatus.FOUND);
    // Mashhad has zero nearby competitors in fixture, so ranks higher on distance/density factors
    expect(opp.payload?.sites[0]?.id).toBe('mhd');

    const cmp = computeComparisonMatrix(fixture, 'province');
    expect(cmp.payload).toHaveLength(3);
  });
});
