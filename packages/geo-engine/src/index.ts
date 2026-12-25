import irProvincesRaw from '@data/boundaries/ir-provinces.json';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import type {CountryConfig} from '@packages/country-config/src/index';
import {DataIntegrityStatus, LocalizedTextSchema} from '@packages/shared/src/index';
import {feature} from 'topojson-client';
import type {GeometryCollection, Topology} from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-50m.json';
import {z} from 'zod';

export interface GeoBounds {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export const ProvinceReferenceSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: LocalizedTextSchema,
  capital: LocalizedTextSchema,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type ProvinceReference = z.infer<typeof ProvinceReferenceSchema>;

export const IRAN_PROVINCES: readonly ProvinceReference[] = z
  .array(ProvinceReferenceSchema)
  .parse(irProvincesRaw);

export function listIranProvinces(): readonly ProvinceReference[] {
  return IRAN_PROVINCES;
}

export function getProvinceById(id: string): ProvinceReference | undefined {
  return IRAN_PROVINCES.find((province) => province.id === id);
}

export interface BoundaryAvailabilityReport {
  countryCode: string;
  status: DataIntegrityStatus;
  loadedLayerCount: number;
  referenceSource: string;
  note: string;
}

/**
 * Checks whether a coordinate falls inside a country's configured bounding box.
 */
export function isCoordinateWithinBounds(point: GeoCoordinate, bounds: GeoBounds): boolean {
  return (
    point.latitude >= bounds.minLat &&
    point.latitude <= bounds.maxLat &&
    point.longitude >= bounds.minLng &&
    point.longitude <= bounds.maxLng
  );
}

/**
 * Computes great-circle distance in kilometers between two coordinates using Haversine formula.
 */
export function haversineDistanceKm(a: GeoCoordinate, b: GeoCoordinate): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Finds the nearest Iranian provincial capital reference for a coordinate.
 * Note: This is a capital-proximity fallback when exact ADM1 polygon joins are absent.
 */
export function findNearestProvince(point: GeoCoordinate): {
  province: ProvinceReference;
  distanceKm: number;
} {
  let best = IRAN_PROVINCES[0]!;
  let bestDist = haversineDistanceKm(point, best);

  for (let i = 1; i < IRAN_PROVINCES.length; i += 1) {
    const candidate = IRAN_PROVINCES[i]!;
    const dist = haversineDistanceKm(point, candidate);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return {province: best, distanceKm: bestDist};
}

/**
 * Phase 1+ boundary availability report reflecting bundled Natural Earth 50m country border
 * and 31 provincial capital reference points (not full ADM1/ADM2 polygons).
 */
export function getBoundaryAvailability(config: CountryConfig): BoundaryAvailabilityReport {
  return {
    countryCode: config.code,
    status: DataIntegrityStatus.FOUND,
    loadedLayerCount: 2,
    referenceSource: 'Natural Earth 50m (ADM0) + 31 Iran Provincial Capital References',
    note: 'Country outline and 31 province capital reference points loaded locally; ADM1/ADM2 polygon boundaries remain optional future imports.',
  };
}

export type LonLatPair = [number, number];
export type RingCoords = LonLatPair[];
export type PolygonRings = RingCoords[];

interface CountryFeatureShape {
  id: string;
  polygons: PolygonRings[];
}

const NEIGHBOR_ISO_NUMERIC_IDS = new Set([
  '368', // Iraq
  '792', // Turkey
  '795', // Turkmenistan
  '004', // Afghanistan
  '586', // Pakistan
  '031', // Azerbaijan
  '051', // Armenia
  '682', // Saudi Arabia
  '414', // Kuwait
  '784', // UAE
  '512', // Oman
  '634', // Qatar
  '048', // Bahrain
  '398', // Kazakhstan
  '860', // Uzbekistan
]);

function extractPolygonsFromGeometry(geometry: {
  type: string;
  coordinates?: unknown;
}): PolygonRings[] {
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)) {
    return [geometry.coordinates as PolygonRings];
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates as PolygonRings[];
  }
  return [];
}

let cachedGeometries: {
  iran: CountryFeatureShape;
  neighbors: CountryFeatureShape[];
} | null = null;

/**
 * Loads real Natural Earth 50m country geometries from world-atlas offline bundle.
 */
export function getIranMapGeometries(): {
  iran: CountryFeatureShape;
  neighbors: CountryFeatureShape[];
} {
  if (cachedGeometries) {
    return cachedGeometries;
  }

  const topology = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<{name?: string}>;
  }>;
  const collection = feature(topology, topology.objects.countries);

  let iran: CountryFeatureShape = {id: '364', polygons: []};
  const neighbors: CountryFeatureShape[] = [];

  for (const feat of collection.features) {
    const id = String(feat.id ?? '');
    if (!feat.geometry) continue;
    if (feat.geometry.type !== 'Polygon' && feat.geometry.type !== 'MultiPolygon') continue;
    if (id === '364') {
      iran = {
        id,
        polygons: extractPolygonsFromGeometry(feat.geometry),
      };
    } else if (NEIGHBOR_ISO_NUMERIC_IDS.has(id)) {
      neighbors.push({
        id,
        polygons: extractPolygonsFromGeometry(feat.geometry),
      });
    }
  }

  cachedGeometries = {iran, neighbors};
  return cachedGeometries;
}

/**
 * Projects lon/lat coordinates into SVG space using a conformal Mercator projection
 * fitted to Iran's geographic extent.
 */
export function createMercatorProjector(
  bounds: GeoBounds,
  width: number,
  height: number,
  padding = 28,
) {
  const lonToX = (lon: number) => (lon * Math.PI) / 180;
  const latToY = (lat: number) => {
    const clamped = Math.max(-85, Math.min(85, lat));
    const rad = (clamped * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  };

  const minX = lonToX(bounds.minLng);
  const maxX = lonToX(bounds.maxLng);
  const minY = latToY(bounds.maxLat);
  const maxY = latToY(bounds.minLat);

  const dataW = maxX - minX;
  const dataH = Math.abs(maxY - minY);
  const availW = Math.max(10, width - padding * 2);
  const availH = Math.max(10, height - padding * 2);
  const scale = Math.min(availW / dataW, availH / dataH);

  const offsetX = padding + (availW - dataW * scale) / 2;
  const offsetY = padding + (availH - dataH * scale) / 2;

  return {
    project: (lon: number, lat: number): {x: number; y: number} => ({
      x: offsetX + (lonToX(lon) - minX) * scale,
      y: offsetY + (latToY(bounds.maxLat) - latToY(lat)) * scale,
    }),
    unproject: (x: number, y: number): GeoCoordinate => {
      const lonRad = minX + (x - offsetX) / scale;
      const lon = (lonRad * 180) / Math.PI;
      const mercY = latToY(bounds.maxLat) - (y - offsetY) / scale;
      const lat = ((2 * Math.atan(Math.exp(mercY)) - Math.PI / 2) * 180) / Math.PI;
      return {
        latitude: Number(lat.toFixed(5)),
        longitude: Number(lon.toFixed(5)),
      };
    },
  };
}

export interface SpatialGridCluster {
  key: string;
  center: GeoCoordinate;
  count: number;
  recordIds: string[];
}

/**
 * Aggregates geocoded business records into deterministic grid cells for zoomed-out heat views.
 */
export function clusterRecordsByGrid(
  records: readonly BusinessRecord[],
  cellSizeDeg = 0.75,
): SpatialGridCluster[] {
  const buckets = new Map<string, {latSum: number; lonSum: number; recordIds: string[]}>();

  for (const rec of records) {
    if (!rec.coordinates) continue;
    const gx = Math.floor(rec.coordinates.longitude / cellSizeDeg);
    const gy = Math.floor(rec.coordinates.latitude / cellSizeDeg);
    const key = `${gx}:${gy}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.latSum += rec.coordinates.latitude;
      existing.lonSum += rec.coordinates.longitude;
      existing.recordIds.push(rec.id);
    } else {
      buckets.set(key, {
        latSum: rec.coordinates.latitude,
        lonSum: rec.coordinates.longitude,
        recordIds: [rec.id],
      });
    }
  }

  return Array.from(buckets.entries()).map(([key, bucket]) => ({
    key,
    center: {
      latitude: bucket.latSum / bucket.recordIds.length,
      longitude: bucket.lonSum / bucket.recordIds.length,
    },
    count: bucket.recordIds.length,
    recordIds: bucket.recordIds,
  }));
}
