import type {ImportedDataset, SavedReportSnapshot} from '@packages/business-schema/src/index';

const DB_NAME = 'mapintel-ir-local-v1';
const DB_VERSION = 1;
const STORE_DATASETS = 'datasets';
const STORE_REPORTS = 'reports';

const memoryDatasets = new Map<string, ImportedDataset>();
const memoryReports = new Map<string, SavedReportSnapshot>();

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DATASETS)) {
        db.createObjectStore(STORE_DATASETS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readAll<T>(storeName: string, fallback: Map<string, T>): Promise<T[]> {
  if (!hasIndexedDb()) {
    return Array.from(fallback.values());
  }
  try {
    const db = await openDatabase();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return Array.from(fallback.values());
  }
}

async function putItem<T extends {id: string}>(
  storeName: string,
  item: T,
  fallback: Map<string, T>,
): Promise<void> {
  fallback.set(item.id, item);
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback already updated
  }
}

async function removeItem<T>(
  storeName: string,
  id: string,
  fallback: Map<string, T>,
): Promise<void> {
  fallback.delete(id);
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback already updated
  }
}

export const datasetStorage = {
  listDatasets: () => readAll<ImportedDataset>(STORE_DATASETS, memoryDatasets),
  saveDataset: (dataset: ImportedDataset) => putItem(STORE_DATASETS, dataset, memoryDatasets),
  deleteDataset: (id: string) => removeItem(STORE_DATASETS, id, memoryDatasets),
  listReports: () => readAll<SavedReportSnapshot>(STORE_REPORTS, memoryReports),
  saveReport: (report: SavedReportSnapshot) => putItem(STORE_REPORTS, report, memoryReports),
  deleteReport: (id: string) => removeItem(STORE_REPORTS, id, memoryReports),
};
