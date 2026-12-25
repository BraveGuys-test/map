import type {
  BusinessRecord,
  ImportedDataset,
  SavedReportSnapshot,
} from '@packages/business-schema/src/index';
import {create} from 'zustand';
import {datasetStorage} from '@/services/datasetStorage';
import {
  fetchCatalogDataset,
  fetchCountyBoundaries,
  fetchCountyStats,
  fetchNationalOsmStats,
  fetchOpenDataManifest,
  fetchProvinceBoundaries,
  type CountyBoundaryCollection,
  type CountyStatsDataset,
  type NationalOsmStats,
  type OpenDataManifest,
  type ProvinceBoundaryCollection,
} from '@/services/openDataCatalog';

const CATALOG_LOADED_KEY = 'mapintel-ir-catalog-snapshot-version';

interface DataStoreState {
  datasets: ImportedDataset[];
  reports: SavedReportSnapshot[];
  activeDatasetId: string | 'ALL';
  hydrated: boolean;
  catalogLoading: boolean;
  catalogManifest: OpenDataManifest | null;
  nationalStats: NationalOsmStats | null;
  provinceBoundaries: ProvinceBoundaryCollection | null;
  countyBoundaries: CountyBoundaryCollection | null;
  countyStats: CountyStatsDataset | null;
  hydrate: () => Promise<void>;
  loadOpenCatalog: (force?: boolean) => Promise<void>;
  addDataset: (dataset: ImportedDataset) => Promise<void>;
  removeDataset: (id: string) => Promise<void>;
  setActiveDatasetId: (id: string | 'ALL') => void;
  addReport: (report: SavedReportSnapshot) => Promise<void>;
  removeReport: (id: string) => Promise<void>;
  getActiveRecords: () => BusinessRecord[];
  getAllRecords: () => BusinessRecord[];
}

export const useDataStore = create<DataStoreState>((set, get) => ({
  datasets: [],
  reports: [],
  activeDatasetId: 'ALL',
  hydrated: false,
  catalogLoading: false,
  catalogManifest: null,
  nationalStats: null,
  provinceBoundaries: null,
  countyBoundaries: null,
  countyStats: null,

  hydrate: async () => {
    if (get().hydrated) return;
    const [
      datasets,
      reports,
      manifest,
      nationalStats,
      provinceBoundaries,
      countyBoundaries,
      countyStats,
    ] = await Promise.all([
      datasetStorage.listDatasets(),
      datasetStorage.listReports(),
      fetchOpenDataManifest(),
      fetchNationalOsmStats(),
      fetchProvinceBoundaries(),
      fetchCountyBoundaries(),
      fetchCountyStats(),
    ]);
    datasets.sort((a, b) => b.importedAtIso.localeCompare(a.importedAtIso));
    reports.sort((a, b) => b.generatedAtIso.localeCompare(a.generatedAtIso));

    set({
      datasets,
      reports,
      catalogManifest: manifest,
      nationalStats,
      provinceBoundaries,
      countyBoundaries,
      countyStats,
      hydrated: true,
    });

    // Automatically seed real open-license HOTOSM/HDX datasets once per snapshot version
    if (manifest) {
      let cachedVersion: string | null = null;
      try {
        cachedVersion = window.localStorage.getItem(CATALOG_LOADED_KEY);
      } catch {
        cachedVersion = null;
      }
      const existingIds = new Set(datasets.map((d) => d.id));
      const hasAnyCatalogDataset = manifest.datasets.some((m) => existingIds.has(m.id));
      if (!hasAnyCatalogDataset && cachedVersion !== manifest.snapshotDate) {
        await get().loadOpenCatalog(false);
      }
    }
  },

  loadOpenCatalog: async (force = false) => {
    if (get().catalogLoading) return;
    set({catalogLoading: true});
    try {
      const [manifest, nationalStats, provinceBoundaries] = await Promise.all([
        get().catalogManifest && !force ? Promise.resolve(get().catalogManifest) : fetchOpenDataManifest(),
        get().nationalStats && !force ? Promise.resolve(get().nationalStats) : fetchNationalOsmStats(),
        get().provinceBoundaries && !force ? Promise.resolve(get().provinceBoundaries) : fetchProvinceBoundaries(),
      ]);

      if (!manifest) {
        set({catalogLoading: false});
        return;
      }

      const existingIds = new Set(get().datasets.map((d) => d.id));
      const targets = force
        ? manifest.datasets
        : manifest.datasets.filter((m) => !existingIds.has(m.id));

      const fetched = await Promise.all(targets.map((meta) => fetchCatalogDataset(meta)));
      const validDatasets = fetched.filter((d): d is ImportedDataset => d !== null);

      for (const ds of validDatasets) {
        await datasetStorage.saveDataset(ds);
      }

      const refreshedIds = new Set(validDatasets.map((d) => d.id));
      const merged = [
        ...validDatasets,
        ...get().datasets.filter((d) => !refreshedIds.has(d.id)),
      ].sort((a, b) => b.validRecordCount - a.validRecordCount);

      try {
        window.localStorage.setItem(CATALOG_LOADED_KEY, manifest.snapshotDate);
      } catch {
        // Ignore storage errors
      }

      set({
        datasets: merged,
        catalogManifest: manifest,
        nationalStats,
        provinceBoundaries,
        catalogLoading: false,
      });
    } catch {
      set({catalogLoading: false});
    }
  },

  addDataset: async (dataset) => {
    await datasetStorage.saveDataset(dataset);
    set((state) => ({
      datasets: [dataset, ...state.datasets.filter((d) => d.id !== dataset.id)],
    }));
  },

  removeDataset: async (id) => {
    await datasetStorage.deleteDataset(id);
    set((state) => ({
      datasets: state.datasets.filter((d) => d.id !== id),
      activeDatasetId: state.activeDatasetId === id ? 'ALL' : state.activeDatasetId,
    }));
  },

  setActiveDatasetId: (id) => set({activeDatasetId: id}),

  addReport: async (report) => {
    await datasetStorage.saveReport(report);
    set((state) => ({
      reports: [report, ...state.reports.filter((r) => r.id !== report.id)],
    }));
  },

  removeReport: async (id) => {
    await datasetStorage.deleteReport(id);
    set((state) => ({
      reports: state.reports.filter((r) => r.id !== id),
    }));
  },

  getActiveRecords: () => {
    const {datasets, activeDatasetId} = get();
    const selected =
      activeDatasetId === 'ALL'
        ? datasets
        : datasets.filter((d) => d.id === activeDatasetId);
    return selected.flatMap((d) => d.records);
  },

  getAllRecords: () => get().datasets.flatMap((d) => d.records),
}));
