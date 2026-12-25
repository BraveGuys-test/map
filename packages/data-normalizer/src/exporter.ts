import type {BusinessRecord} from '@packages/business-schema/src/index';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Exports business records as UTF-8 CSV with BOM for proper Persian rendering in Excel.
 */
export function exportRecordsToCsv(records: readonly BusinessRecord[]): string {
  const headers = [
    'id',
    'name_display',
    'name_search',
    'alternate_name',
    'address_display',
    'latitude',
    'longitude',
    'category_group_id',
    'raw_source_tag',
    'region_ids',
    'integrity_status',
    'confidence_level',
    'confidence_score',
    'source_id',
    'provider_name',
    'license',
    'retrieved_at_iso',
  ];

  const lines = [headers.join(',')];

  for (const rec of records) {
    const firstProv = rec.provenance[0];
    const firstCat = rec.categories[0];
    lines.push(
      [
        rec.id,
        rec.name.displayText,
        rec.name.searchText,
        rec.alternateName?.displayText ?? '',
        rec.address?.displayText ?? '',
        rec.coordinates?.latitude ?? '',
        rec.coordinates?.longitude ?? '',
        firstCat?.groupId ?? '',
        firstCat?.rawSourceTag ?? '',
        rec.regionIds.join(';'),
        rec.integrityStatus,
        rec.confidence.level,
        rec.confidence.score ?? '',
        firstProv?.sourceId ?? '',
        firstProv?.providerName ?? '',
        firstProv?.license ?? '',
        firstProv?.retrievedAtIso ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${lines.join('\n')}\n`;
}

/**
 * Exports business records as a standard GeoJSON FeatureCollection (only geocoded records).
 */
export function exportRecordsToGeoJson(records: readonly BusinessRecord[]): string {
  const features = records
    .filter((rec) => rec.coordinates !== null)
    .map((rec) => ({
      type: 'Feature',
      id: rec.id,
      geometry: {
        type: 'Point',
        coordinates: [rec.coordinates!.longitude, rec.coordinates!.latitude],
      },
      properties: {
        name: rec.name.displayText,
        alternateName: rec.alternateName?.displayText ?? null,
        address: rec.address?.displayText ?? null,
        categoryGroupId: rec.categories[0]?.groupId ?? null,
        rawSourceTag: rec.categories[0]?.rawSourceTag ?? null,
        regionIds: rec.regionIds,
        integrityStatus: rec.integrityStatus,
        confidenceLevel: rec.confidence.level,
        confidenceScore: rec.confidence.score,
        provenance: rec.provenance,
      },
    }));

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      generatedAtIso: new Date().toISOString(),
      features,
    },
    null,
    2,
  );
}

/**
 * Exports arbitrary structured report/records payload as formatted JSON.
 */
export function exportToJson(payload: unknown): string {
  return JSON.stringify(payload, null, 2);
}
