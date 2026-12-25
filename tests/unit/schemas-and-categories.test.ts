import {describe, expect, it} from 'vitest';
import {createUnavailableAnalysisResult} from '@packages/analytics-engine/src/index';
import {BusinessRecordSchema} from '@packages/business-schema/src/index';
import {listCategoryGroups} from '@packages/category-registry/src/index';
import {DataIntegrityStatus} from '@packages/shared/src/index';

describe('Schemas, categories, and integrity statuses', () => {
  it('defines all 10 required bilingual business category groups', () => {
    const groups = listCategoryGroups();
    expect(groups).toHaveLength(10);
    const namesEn = groups.map((g) => g.name.en);
    expect(namesEn).toContain('Food and Restaurants');
    expect(namesEn).toContain('Shopping and Retail');
    expect(namesEn).toContain('Healthcare');
    expect(namesEn).toContain('Education');
    expect(namesEn).toContain('Transportation and Automotive');
    expect(namesEn).toContain('Financial Services');
    expect(namesEn).toContain('Personal Services');
    expect(namesEn).toContain('Accommodation');
    expect(namesEn).toContain('Recreation and Fitness');
    expect(namesEn).toContain('Professional Services');
  });

  it('requires provenance metadata on BusinessRecordSchema', () => {
    const invalid = {
      id: 'rec-1',
      countryCode: 'IR',
      name: {displayText: 'نمونه', searchText: 'نمونه'},
      alternateName: null,
      address: null,
      coordinates: null,
      regionIds: [],
      categories: [],
      integrityStatus: DataIntegrityStatus.FOUND,
      confidence: {
        level: 'UNKNOWN',
        score: null,
        basis: 'test',
        evaluatedAtIso: '2026-01-01T00:00:00.000Z',
      },
      provenance: [],
      createdAtIso: '2026-01-01T00:00:00.000Z',
      updatedAtIso: '2026-01-01T00:00:00.000Z',
    };
    expect(BusinessRecordSchema.safeParse(invalid).success).toBe(false);
  });

  it('creates honest unavailable analysis results with null payload', () => {
    const result = createUnavailableAnalysisResult('competitor-density', 'IR');
    expect(result.integrityStatus).toBe(DataIntegrityStatus.SOURCE_UNAVAILABLE);
    expect(result.payload).toBeNull();
    expect(result.sourcesConsulted).toEqual([]);
  });
});
