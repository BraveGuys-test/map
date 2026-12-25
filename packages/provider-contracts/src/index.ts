import rawIranSources from '@data/sources/iran-sources.json';
import type {BusinessRecord, DataSourceMetadata} from '@packages/business-schema/src/index';
import {
  DataIntegrityStatus,
  DataIntegrityStatusSchema,
  LocalizedTextSchema,
} from '@packages/shared/src/index';
import {z} from 'zod';

export const ProviderIntegrationStatusSchema = z.enum([
  'ENABLED',
  'DISABLED_PHASE_0',
  'PLANNED_ONLY',
]);

export const ProviderTypeSchema = z.enum([
  'open_geodata',
  'batch_extract',
  'administrative_boundaries',
  'user_upload',
  'future_adapter',
]);

export const DataProviderDescriptorSchema = z.object({
  id: z.string().min(1),
  name: LocalizedTextSchema,
  providerType: ProviderTypeSchema,
  integrationStatus: ProviderIntegrationStatusSchema,
  dataAvailability: DataIntegrityStatusSchema,
  license: z.string().min(1),
  attributionRequired: z.boolean(),
  intendedUse: LocalizedTextSchema,
  limitations: LocalizedTextSchema,
  refreshStrategy: LocalizedTextSchema,
});

export type DataProviderDescriptor = z.infer<typeof DataProviderDescriptorSchema>;

export interface ProviderQuery {
  countryCode: string;
  regionId?: string;
  categoryGroupId?: string;
  searchText?: string;
  limit?: number;
}

export interface ProviderFetchResult<TRecord> {
  status: DataIntegrityStatus;
  records: readonly TRecord[];
  metadata: DataSourceMetadata | null;
  reason?: string;
}

/**
 * Provider-neutral contract so future data sources (OSM extracts, HDX, CSV/GeoJSON,
 * or licensed APIs) can be plugged in without modifying intelligence engines.
 */
export interface DataProviderContract {
  readonly descriptor: DataProviderDescriptor;
  isAvailable(): boolean;
  fetchBusinesses(query: ProviderQuery): Promise<ProviderFetchResult<BusinessRecord>>;
}

export const IRAN_CANDIDATE_SOURCES: readonly DataProviderDescriptor[] = z
  .array(DataProviderDescriptorSchema)
  .parse(rawIranSources);

export function listCandidateSources(): readonly DataProviderDescriptor[] {
  return IRAN_CANDIDATE_SOURCES;
}

export function getCandidateSourceById(id: string): DataProviderDescriptor | undefined {
  return IRAN_CANDIDATE_SOURCES.find((source) => source.id === id);
}

/**
 * Phase 0 stub adapter enforcing honest SOURCE_UNAVAILABLE responses
 * while external providers remain disabled.
 */
export function createDisabledProviderAdapter(
  descriptor: DataProviderDescriptor,
): DataProviderContract {
  return {
    descriptor,
    isAvailable: () => false,
    fetchBusinesses: async () => ({
      status: DataIntegrityStatus.SOURCE_UNAVAILABLE,
      records: [],
      metadata: null,
      reason: `Provider "${descriptor.id}" is disabled during Phase 0.`,
    }),
  };
}
