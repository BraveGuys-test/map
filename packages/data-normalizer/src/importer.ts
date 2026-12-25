import {
  BusinessRecordSchema,
  type BusinessRecord,
  type DataSourceMetadata,
  type ImportedDataset,
  type ImportRowIssue,
} from '@packages/business-schema/src/index';
import {listCategoryGroups} from '@packages/category-registry/src/index';
import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {
  createNormalizedTextPair,
  normalizeDigitsToAscii,
  normalizePersianForSearch,
} from '@packages/data-normalizer/src/index';
import {
  findNearestProvince,
  haversineDistanceKm,
  isCoordinateWithinBounds,
  listIranProvinces,
} from '@packages/geo-engine/src/index';
import {DataIntegrityStatus} from '@packages/shared/src/index';

export type ImportFileFormat = 'csv' | 'json' | 'geojson';

export interface ParsedRawDataset {
  format: ImportFileFormat;
  columns: string[];
  rows: Record<string, string>[];
}

export interface ColumnMapping {
  name: string;
  alternateName: string;
  address: string;
  latitude: string;
  longitude: string;
  category: string;
  province: string;
  sourceRecordId: string;
}

export interface ImportMetadataInput {
  datasetName: string;
  fileName: string;
  sourceId: string;
  providerName: string;
  license: string;
  attributionText: string;
  datasetVersion: string;
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * RFC-4180 compliant CSV parser handling quoted commas, escaped quotes, CRLF/LF, and UTF-8 Persian text.
 */
export function parseCsvRows(rawText: string): {columns: string[]; rows: Record<string, string>[]} {
  const text = stripBom(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!text.trim()) {
    return {columns: [], rows: []};
  }

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((v) => v.trim().length > 0)) {
        matrix.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((v) => v.trim().length > 0)) {
    matrix.push(row);
  }

  if (matrix.length === 0) {
    return {columns: [], rows: []};
  }

  const headerRow = matrix[0]!.map((col, idx) => col.trim() || `column_${idx + 1}`);
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const values = matrix[r]!;
    const record: Record<string, string> = {};
    headerRow.forEach((col, cIdx) => {
      record[col] = (values[cIdx] ?? '').trim();
    });
    rows.push(record);
  }

  return {columns: headerRow, rows};
}

function flattenValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return JSON.stringify(val);
}

/**
 * Parses CSV, JSON array, or GeoJSON FeatureCollection into uniform string rows.
 */
export function parseRawImportFile(fileName: string, content: string): ParsedRawDataset {
  const lower = fileName.toLowerCase();
  const clean = stripBom(content);

  if (lower.endsWith('.geojson') || lower.endsWith('.json')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(clean);
    } catch {
      throw new Error('Invalid JSON/GeoJSON syntax.');
    }

    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      (parsed as {type?: unknown}).type === 'FeatureCollection' &&
      Array.isArray((parsed as {features?: unknown}).features)
    ) {
      const features = (parsed as {features: unknown[]}).features;
      const columnSet = new Set<string>(['latitude', 'longitude']);
      const rows: Record<string, string>[] = [];

      for (const feat of features) {
        if (!feat || typeof feat !== 'object') continue;
        const f = feat as {
          id?: unknown;
          properties?: Record<string, unknown> | null;
          geometry?: {type?: string; coordinates?: unknown} | null;
        };
        const row: Record<string, string> = {};

        if (f.id !== undefined && f.id !== null) {
          columnSet.add('id');
          row.id = flattenValue(f.id);
        }

        if (f.properties && typeof f.properties === 'object') {
          for (const [k, v] of Object.entries(f.properties)) {
            columnSet.add(k);
            row[k] = flattenValue(v);
          }
        }

        if (
          f.geometry &&
          f.geometry.type === 'Point' &&
          Array.isArray(f.geometry.coordinates) &&
          f.geometry.coordinates.length >= 2
        ) {
          row.longitude = flattenValue(f.geometry.coordinates[0]);
          row.latitude = flattenValue(f.geometry.coordinates[1]);
        }

        rows.push(row);
      }

      return {format: 'geojson', columns: Array.from(columnSet), rows};
    }

    if (Array.isArray(parsed)) {
      const columnSet = new Set<string>();
      const rows: Record<string, string>[] = [];

      for (const item of parsed) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const row: Record<string, string> = {};
        for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
          columnSet.add(k);
          row[k] = flattenValue(v);
        }
        rows.push(row);
      }

      return {format: 'json', columns: Array.from(columnSet), rows};
    }

    throw new Error('JSON file must be an array of objects or a GeoJSON FeatureCollection.');
  }

  const csv = parseCsvRows(clean);
  return {format: 'csv', ...csv};
}

/**
 * Suggests default column mappings from bilingual English/Persian header names.
 */
export function suggestColumnMapping(columns: readonly string[]): ColumnMapping {
  const findMatch = (patterns: readonly string[]): string => {
    for (const col of columns) {
      const norm = normalizePersianForSearch(col, {lowercase: true});
      if (patterns.some((p) => norm === p || norm.includes(p))) {
        return col;
      }
    }
    return '';
  };

  return {
    name: findMatch(['name', 'title', 'business', 'نام', 'عنوان', 'کسب وکار']),
    alternateName: findMatch(['alt', 'english', 'name_en', 'نام انگلیسی', 'نام دوم']),
    address: findMatch(['address', 'street', 'addr', 'آدرس', 'نشانی', 'خیابان']),
    latitude: findMatch(['latitude', 'lat', 'عرض جغرافیایی', 'عرض', 'y']),
    longitude: findMatch(['longitude', 'lng', 'lon', 'long', 'طول جغرافیایی', 'طول', 'x']),
    category: findMatch(['category', 'type', 'group', 'دسته', 'رسته', 'صنف', 'amenity', 'shop']),
    province: findMatch(['province', 'state', 'region', 'city', 'استان', 'شهر']),
    sourceRecordId: findMatch(['source_id', 'osm_id', 'record_id', 'id', 'شناسه', 'کد']),
  };
}

function resolveCategoryGroupId(rawCategory: string): string {
  const groups = listCategoryGroups();
  if (!rawCategory.trim()) {
    return 'professional-services';
  }
  const norm = normalizePersianForSearch(rawCategory, {lowercase: true});

  for (const group of groups) {
    if (
      norm === group.id ||
      norm === group.code.toLowerCase() ||
      normalizePersianForSearch(group.name.en, {lowercase: true}).includes(norm) ||
      normalizePersianForSearch(group.name.fa, {lowercase: true}).includes(norm) ||
      group.sampleSubcategories.en.some((s) =>
        norm.includes(normalizePersianForSearch(s, {lowercase: true})),
      ) ||
      group.sampleSubcategories.fa.some((s) =>
        norm.includes(normalizePersianForSearch(s, {lowercase: true})),
      )
    ) {
      return group.id;
    }
  }

  // Common OSM tag fallbacks
  if (/restaurant|cafe|bakery|food|fast_food|coffee|رستوران|کافه|نانوا|فست|غذا/.test(norm)) {
    return 'food-and-restaurants';
  }
  if (/shop|store|mall|supermarket|retail|boutique|فروشگاه|سوپر|پوشاک|بازار|مغازه/.test(norm)) {
    return 'shopping-and-retail';
  }
  if (/hospital|clinic|pharmacy|doctor|dentist|health|درمان|بیمارستان|دارو|پزشک|کلینیک/.test(norm)) {
    return 'healthcare';
  }
  if (/school|university|college|education|library|مدرسه|دانشگاه|آموزش|کتاب/.test(norm)) {
    return 'education';
  }
  if (/fuel|parking|auto|car|transport|transit|taxi|بنزین|پارکینگ|خودرو|تعمیرگاه|پایانه/.test(norm)) {
    return 'transportation-and-automotive';
  }
  if (/bank|atm|insurance|exchange|finance|بانک|خودپرداز|بیمه|صرافی|مالی/.test(norm)) {
    return 'financial-services';
  }
  if (/salon|barber|laundry|tailor|repair|آرایش|خشکشویی|خیاط/.test(norm)) {
    return 'personal-services';
  }
  if (/hotel|hostel|lodging|motel|guest|هتل|اقامت|بوم|مهمانسرا/.test(norm)) {
    return 'accommodation';
  }
  if (/gym|fitness|park|cinema|museum|sport|ورزش|باشگاه|پارک|سینما|موزه/.test(norm)) {
    return 'recreation-and-fitness';
  }

  return 'professional-services';
}

function resolveProvinceId(rawProvince: string): string | null {
  if (!rawProvince.trim()) return null;
  const norm = normalizePersianForSearch(rawProvince, {lowercase: true});
  const provinces = listIranProvinces();
  for (const province of provinces) {
    if (
      norm === province.id ||
      norm === province.code.toLowerCase() ||
      norm.includes(normalizePersianForSearch(province.name.fa, {lowercase: true})) ||
      norm.includes(normalizePersianForSearch(province.name.en, {lowercase: true})) ||
      norm.includes(normalizePersianForSearch(province.capital.fa, {lowercase: true})) ||
      norm.includes(normalizePersianForSearch(province.capital.en, {lowercase: true}))
    ) {
      return province.id;
    }
  }
  return null;
}

function parseNumericCoordinate(raw: string): number | null {
  const cleaned = normalizeDigitsToAscii(raw).trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

/**
 * Validates, normalizes, checks bounds, detects duplicate candidates,
 * and builds an ImportedDataset with full source provenance.
 */
export function buildImportedDataset(
  parsed: ParsedRawDataset,
  mapping: ColumnMapping,
  metaInput: ImportMetadataInput,
): ImportedDataset {
  const country = getDefaultCountryConfig();
  const nowIso = new Date().toISOString();
  const datasetId = generateId('ds');
  const metadata: DataSourceMetadata = {
    sourceId: metaInput.sourceId.trim() || `user-upload-${datasetId}`,
    providerName: metaInput.providerName.trim() || 'User-provided dataset',
    license: metaInput.license.trim() || 'User-retained ownership',
    attributionText: metaInput.attributionText.trim() || null,
    retrievedAtIso: nowIso,
    sourceRecordId: null,
    datasetVersion: metaInput.datasetVersion.trim() || null,
  };

  const issues: ImportRowIssue[] = [];
  const records: BusinessRecord[] = [];
  let rejectedRowCount = 0;
  let outsideBoundsCount = 0;

  for (let i = 0; i < parsed.rows.length; i += 1) {
    const rawRow = parsed.rows[i]!;
    const rowNumber = i + 1;
    const rawName = mapping.name ? (rawRow[mapping.name] ?? '') : '';

    if (!rawName.trim()) {
      rejectedRowCount += 1;
      issues.push({
        rowIndex: rowNumber,
        field: 'name',
        severity: 'error',
        message: 'Missing business name; row rejected.',
      });
      continue;
    }

    const rawAlt = mapping.alternateName ? (rawRow[mapping.alternateName] ?? '').trim() : '';
    const rawAddress = mapping.address ? (rawRow[mapping.address] ?? '').trim() : '';
    const rawCategory = mapping.category ? (rawRow[mapping.category] ?? '').trim() : '';
    const rawProvince = mapping.province ? (rawRow[mapping.province] ?? '').trim() : '';
    const rawRecordId = mapping.sourceRecordId ? (rawRow[mapping.sourceRecordId] ?? '').trim() : '';

    const lat = mapping.latitude ? parseNumericCoordinate(rawRow[mapping.latitude] ?? '') : null;
    const lng = mapping.longitude ? parseNumericCoordinate(rawRow[mapping.longitude] ?? '') : null;

    let coordinates: {latitude: number; longitude: number} | null = null;
    if (lat !== null && lng !== null) {
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        issues.push({
          rowIndex: rowNumber,
          field: 'coordinates',
          severity: 'warning',
          message: `Invalid coordinate range (${lat}, ${lng}); coordinates cleared.`,
        });
      } else {
        coordinates = {latitude: lat, longitude: lng};
        if (!isCoordinateWithinBounds(coordinates, country.boundingBox)) {
          outsideBoundsCount += 1;
          issues.push({
            rowIndex: rowNumber,
            field: 'coordinates',
            severity: 'warning',
            message: `Coordinate (${lat}, ${lng}) falls outside Iran bounding box.`,
          });
        }
      }
    } else if (lat !== null || lng !== null) {
      issues.push({
        rowIndex: rowNumber,
        field: 'coordinates',
        severity: 'warning',
        message: 'Incomplete coordinate pair; both latitude and longitude are required.',
      });
    }

    const explicitProvinceId = resolveProvinceId(rawProvince);
    const regionIds: string[] = [];
    if (explicitProvinceId) {
      regionIds.push(explicitProvinceId);
    } else if (coordinates && isCoordinateWithinBounds(coordinates, country.boundingBox)) {
      const nearest = findNearestProvince(coordinates);
      regionIds.push(nearest.province.id);
    }

    const hasAddress = Boolean(rawAddress);
    const hasCoords = coordinates !== null;
    const hasCat = Boolean(rawCategory);
    const completenessScore =
      (hasCoords ? 0.5 : 0) + (hasAddress ? 0.25 : 0) + (hasCat ? 0.15 : 0) + (regionIds.length > 0 ? 0.1 : 0);

    const confidenceLevel =
      completenessScore >= 0.85
        ? 'HIGH'
        : completenessScore >= 0.55
          ? 'MEDIUM'
          : completenessScore > 0
            ? 'LOW'
            : 'UNKNOWN';

    const candidate: BusinessRecord = {
      id: `${datasetId}-rec-${rowNumber}`,
      countryCode: country.code,
      name: createNormalizedTextPair(rawName),
      alternateName: rawAlt ? createNormalizedTextPair(rawAlt) : null,
      address: rawAddress ? createNormalizedTextPair(rawAddress) : null,
      coordinates,
      regionIds,
      categories: [
        {
          groupId: resolveCategoryGroupId(rawCategory),
          subcategoryId: null,
          rawSourceTag: rawCategory || null,
        },
      ],
      integrityStatus: DataIntegrityStatus.FOUND,
      confidence: {
        level: confidenceLevel,
        score: Number(completenessScore.toFixed(2)),
        basis: 'Computed from field completeness on import (coords, address, category, region).',
        evaluatedAtIso: nowIso,
      },
      provenance: [
        {
          ...metadata,
          sourceRecordId: rawRecordId || null,
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const validated = BusinessRecordSchema.safeParse(candidate);
    if (!validated.success) {
      rejectedRowCount += 1;
      issues.push({
        rowIndex: rowNumber,
        field: 'record',
        severity: 'error',
        message: validated.error.issues[0]?.message ?? 'Schema validation failed.',
      });
      continue;
    }

    records.push(validated.data);
  }

  // Duplicate candidate detection (same normalized name within 0.2 km or both ungeocoded)
  const duplicateSet = new Set<string>();
  const byName = new Map<string, BusinessRecord[]>();
  for (const rec of records) {
    const existing = byName.get(rec.name.searchText);
    if (existing) {
      for (const other of existing) {
        if (rec.coordinates && other.coordinates) {
          if (haversineDistanceKm(rec.coordinates, other.coordinates) <= 0.2) {
            duplicateSet.add(rec.id);
          }
        } else if (!rec.coordinates && !other.coordinates) {
          duplicateSet.add(rec.id);
        }
      }
      existing.push(rec);
    } else {
      byName.set(rec.name.searchText, [rec]);
    }
  }

  return {
    id: datasetId,
    name: metaInput.datasetName.trim() || metaInput.fileName,
    format: parsed.format,
    fileName: metaInput.fileName,
    countryCode: country.code,
    metadata,
    totalRowsInput: parsed.rows.length,
    validRecordCount: records.length,
    rejectedRowCount,
    outsideBoundsCount,
    duplicateCandidateCount: duplicateSet.size,
    issues,
    records,
    importedAtIso: nowIso,
  };
}

/**
 * Generates a blank CSV header template (zero fake records).
 */
export function generateBlankCsvTemplate(): string {
  return '\uFEFFname,alternate_name,address,latitude,longitude,category,province,source_record_id\n';
}

/**
 * Generates a blank GeoJSON FeatureCollection template (zero fake features).
 */
export function generateBlankGeoJsonTemplate(): string {
  return JSON.stringify(
    {
      type: 'FeatureCollection',
      metadata: {
        countryCode: 'IR',
        schema: 'MAPINTEL_IR_IMPORT_TEMPLATE_V1',
        note: 'Add Point features with properties.name, properties.address, properties.category, properties.province.',
      },
      features: [],
    },
    null,
    2,
  );
}
