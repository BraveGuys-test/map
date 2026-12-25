import {describe, expect, it} from 'vitest';
import {
  buildImportedDataset,
  generateBlankCsvTemplate,
  generateBlankGeoJsonTemplate,
  parseCsvRows,
  parseRawImportFile,
  suggestColumnMapping,
} from '@packages/data-normalizer/src/importer';
import {exportRecordsToCsv, exportRecordsToGeoJson} from '@packages/data-normalizer/src/exporter';

describe('CSV / JSON / GeoJSON importer and exporter', () => {
  it('parses RFC-4180 CSV with UTF-8 BOM, quoted commas, and Persian text', () => {
    const csv =
      '\uFEFFname,address,latitude,longitude,category,province\n' +
      '"كافه پارس, شعبه ۱","تهران، خیابان ولیعصر، پلاک ۱۲",35.72,51.41,cafe,تهران\n' +
      'داروخانه سینا,اصفهان,32.65,51.67,pharmacy,اصفهان\n';

    const parsed = parseCsvRows(csv);
    expect(parsed.columns).toEqual([
      'name',
      'address',
      'latitude',
      'longitude',
      'category',
      'province',
    ]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]?.name).toBe('كافه پارس, شعبه ۱');
  });

  it('auto-maps columns, preserves displayText, normalizes searchText, flags bounds & duplicates', () => {
    const csv =
      'name,address,latitude,longitude,category,province\n' +
      'كافه پارس,تهران,35.70,51.40,cafe,تهران\n' +
      'کافه پارس,تهران,35.7005,51.4005,cafe,تهران\n' +
      'خارج از محدوده,پاریس,48.85,2.35,restaurant,\n' +
      ',بدون نام,35.7,51.4,shop,\n';

    const parsed = parseRawImportFile('test.csv', csv);
    const mapping = suggestColumnMapping(parsed.columns);
    expect(mapping.name).toBe('name');
    expect(mapping.latitude).toBe('latitude');

    const dataset = buildImportedDataset(parsed, mapping, {
      datasetName: 'Test Fixture',
      fileName: 'test.csv',
      sourceId: 'test-fixture',
      providerName: 'Unit Test',
      license: 'CC0',
      attributionText: '',
      datasetVersion: '1.0',
    });

    expect(dataset.totalRowsInput).toBe(4);
    expect(dataset.validRecordCount).toBe(3);
    expect(dataset.rejectedRowCount).toBe(1);
    expect(dataset.outsideBoundsCount).toBe(1);
    expect(dataset.duplicateCandidateCount).toBe(1);
    expect(dataset.records[0]?.name.displayText).toBe('كافه پارس');
    expect(dataset.records[0]?.name.searchText).toBe('کافه پارس');
    expect(dataset.records[0]?.categories[0]?.groupId).toBe('food-and-restaurants');
  });

  it('parses GeoJSON FeatureCollection and round-trips exports', () => {
    const geojson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'f-1',
          geometry: {type: 'Point', coordinates: [51.389, 35.6892]},
          properties: {name: 'رستوران تست', category: 'restaurant', province: 'Tehran'},
        },
      ],
    });
    const parsed = parseRawImportFile('sample.geojson', geojson);
    expect(parsed.format).toBe('geojson');
    expect(parsed.rows).toHaveLength(1);

    const ds = buildImportedDataset(parsed, suggestColumnMapping(parsed.columns), {
      datasetName: 'GeoJSON Fixture',
      fileName: 'sample.geojson',
      sourceId: 'geo-test',
      providerName: 'Test',
      license: 'CC0',
      attributionText: '',
      datasetVersion: '1',
    });

    const exportedCsv = exportRecordsToCsv(ds.records);
    expect(exportedCsv.startsWith('\uFEFF')).toBe(true);
    expect(exportedCsv).toContain('رستوران تست');

    const exportedGeo = JSON.parse(exportRecordsToGeoJson(ds.records)) as {
      type: string;
      features: unknown[];
    };
    expect(exportedGeo.type).toBe('FeatureCollection');
    expect(exportedGeo.features).toHaveLength(1);
  });

  it('generates blank templates with zero fake business records', () => {
    const csvTpl = generateBlankCsvTemplate();
    expect(csvTpl.trim().split('\n')).toHaveLength(1);
    const geoTpl = JSON.parse(generateBlankGeoJsonTemplate()) as {features: unknown[]};
    expect(geoTpl.features).toEqual([]);
  });
});
