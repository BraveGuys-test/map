import {
  DataIntegrityStatusSchema,
  LocalizedTextSchema,
} from '@packages/shared/src/index';
import {z} from 'zod';

export const AdministrativeRegionSchema = z.object({
  id: z.string().min(1),
  countryCode: z.string().length(2),
  level: z.number().int().positive(),
  levelCode: z.string().min(1),
  name: LocalizedTextSchema,
  parentId: z.string().min(1).nullable(),
  externalCode: z.string().optional(),
  sourceId: z.string().min(1),
  retrievedAtIso: z.string().datetime(),
});

export type AdministrativeRegion = z.infer<typeof AdministrativeRegionSchema>;

export const DataConfidenceLevelSchema = z.enum(['HIGH', 'MEDIUM', 'LOW', 'UNKNOWN']);

export const DataConfidenceSchema = z.object({
  level: DataConfidenceLevelSchema,
  score: z.number().min(0).max(1).nullable(),
  basis: z.string().min(1),
  evaluatedAtIso: z.string().datetime(),
});

export type DataConfidence = z.infer<typeof DataConfidenceSchema>;

export const DataSourceMetadataSchema = z.object({
  sourceId: z.string().min(1),
  providerName: z.string().min(1),
  license: z.string().min(1),
  attributionText: z.string().nullable(),
  retrievedAtIso: z.string().datetime(),
  sourceRecordId: z.string().nullable(),
  datasetVersion: z.string().nullable(),
});

export type DataSourceMetadata = z.infer<typeof DataSourceMetadataSchema>;

export const TextFieldWithSearchSchema = z.object({
  displayText: z.string().min(1),
  searchText: z.string().min(1),
});

export const CoordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const BusinessCategoryRefSchema = z.object({
  groupId: z.string().min(1),
  subcategoryId: z.string().min(1).nullable(),
  rawSourceTag: z.string().nullable(),
});

export const BusinessRecordSchema = z.object({
  id: z.string().min(1),
  countryCode: z.string().length(2),
  name: TextFieldWithSearchSchema,
  alternateName: TextFieldWithSearchSchema.nullable(),
  address: TextFieldWithSearchSchema.nullable(),
  coordinates: CoordinatesSchema.nullable(),
  regionIds: z.array(z.string().min(1)),
  categories: z.array(BusinessCategoryRefSchema),
  integrityStatus: DataIntegrityStatusSchema,
  confidence: DataConfidenceSchema,
  provenance: z.array(DataSourceMetadataSchema).min(1),
  createdAtIso: z.string().datetime(),
  updatedAtIso: z.string().datetime(),
});

export type BusinessRecord = z.infer<typeof BusinessRecordSchema>;

export const GeographicAnalysisResultSchema = z.object({
  analysisId: z.string().min(1),
  countryCode: z.string().length(2),
  regionId: z.string().min(1).nullable(),
  integrityStatus: DataIntegrityStatusSchema,
  summary: LocalizedTextSchema,
  sourcesConsulted: z.array(DataSourceMetadataSchema),
  generatedAtIso: z.string().datetime(),
  payload: z.unknown().nullable(),
});

export type GeographicAnalysisResult = z.infer<typeof GeographicAnalysisResultSchema>;

export const ImportRowIssueSchema = z.object({
  rowIndex: z.number().int().nonnegative(),
  field: z.string().min(1),
  severity: z.enum(['error', 'warning']),
  message: z.string().min(1),
});

export type ImportRowIssue = z.infer<typeof ImportRowIssueSchema>;

export const ImportedDatasetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  format: z.enum(['csv', 'json', 'geojson']),
  fileName: z.string().min(1),
  countryCode: z.string().length(2),
  metadata: DataSourceMetadataSchema,
  totalRowsInput: z.number().int().nonnegative(),
  validRecordCount: z.number().int().nonnegative(),
  rejectedRowCount: z.number().int().nonnegative(),
  outsideBoundsCount: z.number().int().nonnegative(),
  duplicateCandidateCount: z.number().int().nonnegative(),
  issues: z.array(ImportRowIssueSchema),
  records: z.array(BusinessRecordSchema),
  importedAtIso: z.string().datetime(),
});

export type ImportedDataset = z.infer<typeof ImportedDatasetSchema>;

export const SavedReportSnapshotSchema = z.object({
  id: z.string().min(1),
  reportType: z.enum(['coverage', 'category_summary', 'scenario_comparison', 'full_audit']),
  title: LocalizedTextSchema,
  countryCode: z.string().length(2),
  integrityStatus: DataIntegrityStatusSchema,
  datasetIds: z.array(z.string().min(1)),
  sourcesConsulted: z.array(DataSourceMetadataSchema),
  summaryText: LocalizedTextSchema,
  methodologyNote: LocalizedTextSchema,
  dataSnapshot: z.record(z.string(), z.unknown()),
  generatedAtIso: z.string().datetime(),
});

export type SavedReportSnapshot = z.infer<typeof SavedReportSnapshotSchema>;
