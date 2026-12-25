import {useMemo, useRef, useState, type MouseEvent, type WheelEvent} from 'react';
import {Minus, Plus, RotateCcw} from 'lucide-react';
import type {BusinessRecord} from '@packages/business-schema/src/index';
import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {
  clusterRecordsByGrid,
  createMercatorProjector,
  getIranMapGeometries,
  getProvinceById,
  listIranProvinces,
  type GeoBounds,
  type GeoCoordinate,
  type PolygonRings,
} from '@packages/geo-engine/src/index';
import {formatNumberForLocale, getLocalizedText} from '@packages/shared/src/index';
import {useI18n} from '@/hooks/useI18n';
import type {CountyStatRecord} from '@/services/openDataCatalog';
import {useDataStore} from '@/store/useDataStore';

interface IranVectorMapProps {
  records: readonly BusinessRecord[];
  selectedRecordId?: string | null;
  onSelectRecord?: (record: BusinessRecord) => void;
  focusProvinceId?: string | null;
  onSelectProvince?: (provinceId: string) => void;
  selectedCountyId?: string | null;
  onSelectCounty?: (county: CountyStatRecord) => void;
  boundaryLevel?: 'provinces' | 'counties';
  choroplethMode?: 'density' | 'gaps';
  onSelectCoordinate?: (coord: GeoCoordinate) => void;
  markerTarget?: GeoCoordinate | null;
  showProvinceLabels?: boolean;
  showClusters?: boolean;
  showChoropleth?: boolean;
}

const VIEW_WIDTH = 920;
const VIEW_HEIGHT = 640;

const MAJOR_PROVINCES = new Set([
  'ir-tehran',
  'ir-khorasan-razavi',
  'ir-isfahan',
  'ir-fars',
  'ir-east-azerbaijan',
  'ir-khuzestan',
  'ir-yazd',
  'ir-kerman',
  'ir-sistan-baluchestan',
  'ir-hormozgan',
  'ir-gilan',
  'ir-kermanshah',
  'ir-mazandaran',
]);

function polygonsToSvgPath(
  polygons: readonly PolygonRings[],
  project: (lon: number, lat: number) => {x: number; y: number},
): string {
  const parts: string[] = [];
  for (const polygon of polygons) {
    for (const ring of polygon) {
      if (ring.length < 2) continue;
      const first = ring[0]!;
      const p0 = project(first[0], first[1]);
      parts.push(`M${p0.x.toFixed(1)},${p0.y.toFixed(1)}`);
      for (let i = 1; i < ring.length; i += 1) {
        const pt = ring[i]!;
        const p = project(pt[0], pt[1]);
        parts.push(`L${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      parts.push('Z');
    }
  }
  return parts.join('');
}

function getDensityFillClass(ratio: number, isFocused: boolean): string {
  if (isFocused) {
    return 'fill-cyan-300/65 stroke-cyan-900 dark:fill-sky-500/45 dark:stroke-sky-200';
  }
  if (ratio <= 0) {
    return 'fill-white stroke-slate-300/80 dark:fill-slate-800/90 dark:stroke-slate-700';
  }
  if (ratio < 0.12) {
    return 'fill-cyan-50 stroke-slate-300/90 dark:fill-sky-950/60 dark:stroke-slate-700';
  }
  if (ratio < 0.25) {
    return 'fill-cyan-100/90 stroke-slate-300/90 dark:fill-sky-900/55 dark:stroke-slate-600';
  }
  if (ratio < 0.45) {
    return 'fill-cyan-200/80 stroke-cyan-700/35 dark:fill-sky-800/55 dark:stroke-sky-500/40';
  }
  if (ratio < 0.7) {
    return 'fill-cyan-300/70 stroke-cyan-800/45 dark:fill-sky-700/60 dark:stroke-sky-400/50';
  }
  return 'fill-cyan-500/55 stroke-cyan-900/55 dark:fill-sky-500/55 dark:stroke-sky-300/60';
}

function getGapFillClass(missingCount: number, scarceCount: number, isFocused: boolean): string {
  if (isFocused) {
    return 'fill-cyan-300/65 stroke-cyan-900 dark:fill-sky-500/45 dark:stroke-sky-200';
  }
  if (missingCount >= 4) {
    return 'fill-rose-400/75 stroke-rose-700/45 dark:fill-rose-600/65 dark:stroke-rose-400/50';
  }
  if (missingCount >= 2) {
    return 'fill-rose-200/85 stroke-rose-400/50 dark:fill-rose-900/60 dark:stroke-rose-700/55';
  }
  if (missingCount === 1) {
    return 'fill-amber-200/80 stroke-amber-500/45 dark:fill-amber-800/55 dark:stroke-amber-600/55';
  }
  if (scarceCount >= 2) {
    return 'fill-amber-100/80 stroke-slate-300/90 dark:fill-amber-950/55 dark:stroke-slate-700';
  }
  return 'fill-emerald-100/85 stroke-emerald-500/35 dark:fill-emerald-900/45 dark:stroke-emerald-700/50';
}

function computeBoundsFromPolygons(polygonsList: PolygonRings[][], fallback: GeoBounds): GeoBounds {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const polys of polygonsList) {
    for (const poly of polys) {
      for (const ring of poly) {
        for (const [lon, lat] of ring) {
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
          if (lon < minLng) minLng = lon;
          if (lon > maxLng) maxLng = lon;
        }
      }
    }
  }
  if (!Number.isFinite(minLat) || !Number.isFinite(minLng)) return fallback;
  const latPad = Math.max(0.25, (maxLat - minLat) * 0.12);
  const lngPad = Math.max(0.25, (maxLng - minLng) * 0.12);
  return {
    minLat: minLat - latPad,
    maxLat: maxLat + latPad,
    minLng: minLng - lngPad,
    maxLng: maxLng + lngPad,
  };
}

export function IranVectorMap({
  records,
  selectedRecordId,
  onSelectRecord,
  focusProvinceId,
  onSelectProvince,
  selectedCountyId,
  onSelectCounty,
  boundaryLevel = 'provinces',
  choroplethMode = 'density',
  onSelectCoordinate,
  markerTarget,
  showProvinceLabels = true,
  showClusters = false,
  showChoropleth = true,
}: IranVectorMapProps) {
  const {locale} = useI18n();
  const isFa = locale === 'fa-IR';
  const country = getDefaultCountryConfig();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const provinceBoundaries = useDataStore((state) => state.provinceBoundaries);
  const countyBoundaries = useDataStore((state) => state.countyBoundaries);
  const countyStats = useDataStore((state) => state.countyStats);
  const nationalStats = useDataStore((state) => state.nationalStats);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({x: 0, y: 0});
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({clientX: 0, clientY: 0, panX: 0, panY: 0, moved: false});
  const [hoverCoord, setHoverCoord] = useState<GeoCoordinate | null>(null);
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [hoveredCountyId, setHoveredCountyId] = useState<string | null>(null);

  const showingCounties = boundaryLevel === 'counties' && countyBoundaries !== null;

  // Lookup county stats by ID
  const countyStatMap = useMemo(() => {
    const map = new Map<string, CountyStatRecord>();
    if (countyStats) {
      for (const c of countyStats.counties) map.set(c.id, c);
    }
    return map;
  }, [countyStats]);

  // Fit bounds tightly when inspecting a single province's counties
  const activeBounds = useMemo(() => {
    if (showingCounties && focusProvinceId && countyBoundaries) {
      const targetPolys = countyBoundaries.features
        .filter((f) => f.provinceId === focusProvinceId)
        .map((f) => f.polygons);
      if (targetPolys.length > 0) {
        return computeBoundsFromPolygons(targetPolys, country.boundingBox);
      }
    }
    return country.boundingBox;
  }, [showingCounties, focusProvinceId, countyBoundaries, country.boundingBox]);

  const {projector, iranPath, neighborPaths, provinces} = useMemo(() => {
    const proj = createMercatorProjector(activeBounds, VIEW_WIDTH, VIEW_HEIGHT, 32);
    const {iran, neighbors} = getIranMapGeometries();
    return {
      projector: proj,
      iranPath: polygonsToSvgPath(iran.polygons, proj.project),
      neighborPaths: neighbors.map((n) => ({
        id: n.id,
        d: polygonsToSvgPath(n.polygons, proj.project),
      })),
      provinces: listIranProvinces(),
    };
  }, [activeBounds]);

  const provincePaths = useMemo(() => {
    if (!provinceBoundaries) return [];
    return provinceBoundaries.features.map((feat) => ({
      id: feat.id,
      nameFa: feat.nameFa,
      nameEn: feat.nameEn,
      d: polygonsToSvgPath(feat.polygons, projector.project),
    }));
  }, [provinceBoundaries, projector]);

  const countyPaths = useMemo(() => {
    if (!showingCounties || !countyBoundaries) return [];
    return countyBoundaries.features.map((feat) => ({
      ...feat,
      d: polygonsToSvgPath(feat.polygons, projector.project),
      stat: countyStatMap.get(feat.id) ?? null,
    }));
  }, [showingCounties, countyBoundaries, projector, countyStatMap]);

  const maxCountyTotal = useMemo(() => {
    if (!showingCounties) return 0;
    let m = 0;
    for (const feat of countyPaths) {
      if (focusProvinceId && feat.provinceId !== focusProvinceId) continue;
      if (feat.stat && feat.stat.total > m) m = feat.stat.total;
    }
    return m;
  }, [showingCounties, countyPaths, focusProvinceId]);

  const provinceCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (nationalStats) {
      for (const [provId, count] of Object.entries(nationalStats.byProvince)) {
        map.set(provId, count);
      }
    } else {
      for (const rec of records) {
        for (const rid of rec.regionIds) {
          map.set(rid, (map.get(rid) ?? 0) + 1);
        }
      }
    }
    let maxVal = 0;
    for (const v of map.values()) {
      if (v > maxVal) maxVal = v;
    }
    return {map, maxVal};
  }, [nationalStats, records]);

  const loadedProvinceCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const rec of records) {
      for (const rid of rec.regionIds) {
        map.set(rid, (map.get(rid) ?? 0) + 1);
      }
    }
    return map;
  }, [records]);

  const geocodedRecords = useMemo(
    () => records.filter((rec) => rec.coordinates !== null),
    [records],
  );

  const clusters = useMemo(() => {
    if (showingCounties && !focusProvinceId) return [];
    if (!showClusters || geocodedRecords.length < 15 || zoom >= 2.6) return [];
    const cellDeg = zoom >= 1.8 ? 0.85 : zoom >= 1.3 ? 1.45 : 2.35;
    return clusterRecordsByGrid(geocodedRecords, cellDeg);
  }, [showingCounties, focusProvinceId, geocodedRecords, showClusters, zoom]);

  const hoveredProvince = useMemo(
    () => (hoveredProvinceId ? provinces.find((p) => p.id === hoveredProvinceId) ?? null : null),
    [hoveredProvinceId, provinces],
  );

  const hoveredCounty = useMemo(
    () => (hoveredCountyId ? countyStatMap.get(hoveredCountyId) ?? null : null),
    [hoveredCountyId, countyStatMap],
  );

  const handleReset = () => {
    setZoom(1);
    setPan({x: 0, y: 0});
  };

  const toSvgCoords = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const sx = ((clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const sy = ((clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    const worldX = (sx - VIEW_WIDTH / 2 - pan.x) / zoom + VIEW_WIDTH / 2;
    const worldY = (sy - VIEW_HEIGHT / 2 - pan.y) / zoom + VIEW_HEIGHT / 2;
    return projector.unproject(worldX, worldY);
  };

  const handleWheel = (event: WheelEvent<SVGSVGElement>) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.2 : 1 / 1.2;
    setZoom((prev) => Math.max(1, Math.min(8, Number((prev * factor).toFixed(2)))));
  };

  const handleMouseDown = (event: MouseEvent<SVGSVGElement>) => {
    setDragging(true);
    dragStartRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handleMouseMove = (event: MouseEvent<SVGSVGElement>) => {
    const coord = toSvgCoords(event.clientX, event.clientY);
    if (coord) setHoverCoord(coord);
    if (!dragging) return;

    const dx = event.clientX - dragStartRef.current.clientX;
    const dy = event.clientY - dragStartRef.current.clientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragStartRef.current.moved = true;
    }
    const rect = svgRef.current?.getBoundingClientRect();
    const scaleX = rect ? VIEW_WIDTH / rect.width : 1;
    const scaleY = rect ? VIEW_HEIGHT / rect.height : 1;
    setPan({
      x: dragStartRef.current.panX + dx * scaleX,
      y: dragStartRef.current.panY + dy * scaleY,
    });
  };

  const handleMouseUp = (event: MouseEvent<SVGSVGElement>) => {
    const moved = dragStartRef.current.moved;
    setDragging(false);
    if (!moved && onSelectCoordinate) {
      const coord = toSvgCoords(event.clientX, event.clientY);
      if (coord) onSelectCoordinate(coord);
    }
  };

  const invScale = 1 / zoom;
  const targetPoint = markerTarget
    ? projector.project(markerTarget.longitude, markerTarget.latitude)
    : null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          aria-label={
            isFa
              ? 'نقشه برداری تعاملی ایران (Natural Earth 50m + مرز ۳۱ استان و ۴۲۹ شهرستان)'
              : 'Interactive vector map of Iran (31 provinces and 429 ADM2 counties)'
          }
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            setDragging(false);
            setHoverCoord(null);
            setHoveredProvinceId(null);
            setHoveredCountyId(null);
          }}
          className={`h-[440px] w-full select-none bg-sky-50/70 sm:h-[540px] dark:bg-slate-950 ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <g
            transform={`translate(${VIEW_WIDTH / 2 + pan.x}, ${VIEW_HEIGHT / 2 + pan.y}) scale(${zoom}) translate(${-VIEW_WIDTH / 2}, ${-VIEW_HEIGHT / 2})`}
          >
            {/* Neighboring countries (context) */}
            {neighborPaths.map((neighbor) => (
              <path
                key={neighbor.id}
                d={neighbor.d}
                className="fill-slate-200/60 stroke-slate-300 dark:fill-slate-900/90 dark:stroke-slate-800"
                strokeWidth={0.75 * invScale}
              />
            ))}

            {/* Base Iran silhouette */}
            <path
              d={iranPath}
              className="fill-white stroke-cyan-800/75 dark:fill-slate-800/90 dark:stroke-sky-400/70"
              strokeWidth={1.35 * invScale}
            />

            {/* Layer A: 429 Real OCHA ADM2 County Polygons */}
            {showingCounties
              ? countyPaths.map((county) => {
                  const inFocusProv = !focusProvinceId || county.provinceId === focusProvinceId;
                  const isSelected = county.id === selectedCountyId;
                  const isHovered = county.id === hoveredCountyId;
                  const stat = county.stat;

                  let colorClass = 'fill-slate-100/70 stroke-slate-300/60 dark:fill-slate-900/50 dark:stroke-slate-800';
                  if (inFocusProv) {
                    if (showChoropleth && stat) {
                      colorClass =
                        choroplethMode === 'gaps'
                          ? getGapFillClass(stat.missingCount, stat.scarceCount, isSelected)
                          : getDensityFillClass(
                              maxCountyTotal > 0 ? Math.sqrt(stat.total / maxCountyTotal) : 0,
                              isSelected,
                            );
                    } else {
                      colorClass = isSelected
                        ? 'fill-cyan-300/60 stroke-cyan-900 dark:fill-sky-500/40 dark:stroke-sky-200'
                        : 'fill-white stroke-slate-400/60 hover:fill-cyan-100/40 dark:fill-slate-800/80 dark:stroke-slate-600/70';
                    }
                  }

                  return (
                    <path
                      key={county.id}
                      d={county.d}
                      onMouseEnter={() => {
                        if (inFocusProv) setHoveredCountyId(county.id);
                      }}
                      onMouseLeave={() =>
                        setHoveredCountyId((curr) => (curr === county.id ? null : curr))
                      }
                      onClick={(e) => {
                        if (dragStartRef.current.moved || !stat || !onSelectCounty) return;
                        e.stopPropagation();
                        onSelectCounty(stat);
                      }}
                      className={`${colorClass} ${
                        inFocusProv && onSelectCounty ? 'cursor-pointer' : 'pointer-events-none'
                      } transition-colors duration-100`}
                      strokeWidth={(isSelected || isHovered ? 1.5 : focusProvinceId ? 0.85 : 0.45) * invScale}
                    />
                  );
                })
              : /* Layer B: 31 Real OSM Province Polygons */
                provincePaths.map((prov) => {
                  const isFocused = prov.id === focusProvinceId;
                  const count = provinceCounts.map.get(prov.id) ?? 0;
                  const ratio =
                    showChoropleth && provinceCounts.maxVal > 0
                      ? Math.sqrt(count / provinceCounts.maxVal)
                      : 0;
                  const colorClass = showChoropleth
                    ? getDensityFillClass(ratio, isFocused)
                    : isFocused
                      ? 'fill-cyan-200/45 stroke-cyan-800 dark:fill-sky-500/25 dark:stroke-sky-300'
                      : 'fill-transparent stroke-slate-400/60 hover:fill-cyan-100/40 dark:stroke-slate-600/70 dark:hover:fill-sky-500/15';
                  return (
                    <path
                      key={prov.id}
                      d={prov.d}
                      onMouseEnter={() => setHoveredProvinceId(prov.id)}
                      onMouseLeave={() =>
                        setHoveredProvinceId((curr) => (curr === prov.id ? null : curr))
                      }
                      onClick={(e) => {
                        if (dragStartRef.current.moved || !onSelectProvince) return;
                        e.stopPropagation();
                        onSelectProvince(prov.id === focusProvinceId ? 'ALL' : prov.id);
                      }}
                      className={`${colorClass} ${
                        onSelectProvince ? 'cursor-pointer' : ''
                      } transition-colors duration-150`}
                      strokeWidth={(isFocused ? 1.6 : 0.7) * invScale}
                    />
                  );
                })}

            {/* Crisp outer border */}
            <path
              d={iranPath}
              className="pointer-events-none fill-none stroke-cyan-800/80 dark:stroke-sky-400/70"
              strokeWidth={1.3 * invScale}
            />

            {/* Province outline overlay when viewing counties of a province */}
            {showingCounties && focusProvinceId
              ? provincePaths
                  .filter((p) => p.id === focusProvinceId)
                  .map((p) => (
                    <path
                      key={`outline-${p.id}`}
                      d={p.d}
                      className="pointer-events-none fill-none stroke-cyan-900 dark:stroke-sky-300"
                      strokeWidth={1.5 * invScale}
                    />
                  ))
              : null}

            {/* Cluster bubbles (provinces view or focused province) */}
            {clusters.length > 0
              ? clusters.map((cluster) => {
                  const pt = projector.project(cluster.center.longitude, cluster.center.latitude);
                  const r = Math.min(15.5, 7 + Math.sqrt(cluster.count) * 0.72) * invScale;
                  return (
                    <g
                      key={cluster.key}
                      transform={`translate(${pt.x}, ${pt.y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoom((prev) => Math.min(8, Number((prev * 1.75).toFixed(2))));
                      }}
                      className="cursor-pointer"
                    >
                      <circle
                        r={r}
                        className="fill-cyan-900/90 stroke-white transition-colors hover:fill-cyan-950 dark:fill-sky-400/95 dark:stroke-slate-950"
                        strokeWidth={1.6 * invScale}
                      />
                      <text
                        y={3 * invScale}
                        textAnchor="middle"
                        fontSize={8.5 * invScale}
                        fontWeight={600}
                        className="fill-white tabular-nums dark:fill-slate-950"
                      >
                        {cluster.count}
                      </text>
                    </g>
                  );
                })
              : !showingCounties
                ? geocodedRecords.slice(0, 1500).map((rec) => {
                    const pt = projector.project(
                      rec.coordinates!.longitude,
                      rec.coordinates!.latitude,
                    );
                    const isSelected = rec.id === selectedRecordId;
                    return (
                      <circle
                        key={rec.id}
                        cx={pt.x}
                        cy={pt.y}
                        r={(isSelected ? 7 : 4.2) * invScale}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRecord?.(rec);
                        }}
                        className={`cursor-pointer transition-opacity ${
                          isSelected
                            ? 'fill-amber-500 stroke-slate-900 dark:fill-amber-400 dark:stroke-white'
                            : 'fill-cyan-800 stroke-white hover:fill-cyan-950 dark:fill-sky-400 dark:stroke-slate-950'
                        }`}
                        strokeWidth={1.2 * invScale}
                      >
                        <title>{rec.name.displayText}</title>
                      </circle>
                    );
                  })
                : null}

            {/* Labels: County labels when viewing a focused province or zoomed in; else Province labels */}
            {showingCounties && showProvinceLabels
              ? countyPaths
                  .filter((c) => {
                    if (focusProvinceId) return c.provinceId === focusProvinceId;
                    return zoom >= 2.2 || c.id === hoveredCountyId || c.id === selectedCountyId;
                  })
                  .map((c) => {
                    const pt = projector.project(c.cx, c.cy);
                    return (
                      <text
                        key={`clbl-${c.id}`}
                        x={pt.x}
                        y={pt.y}
                        textAnchor="middle"
                        fontSize={(focusProvinceId ? 10 : 7.5) * invScale}
                        strokeWidth={3 * invScale}
                        strokeLinejoin="round"
                        style={{paintOrder: 'stroke'}}
                        className="pointer-events-none fill-slate-900 stroke-white/95 font-medium dark:fill-slate-100 dark:stroke-slate-950/95"
                      >
                        {isFa ? c.nameFa : c.nameEn}
                      </text>
                    );
                  })
              : showProvinceLabels
                ? provinces.map((prov) => {
                    const pt = projector.project(prov.longitude, prov.latitude);
                    const isFocused = prov.id === focusProvinceId;
                    const showText =
                      isFocused ||
                      prov.id === hoveredProvinceId ||
                      zoom >= 1.5 ||
                      MAJOR_PROVINCES.has(prov.id);
                    if (!showText) return null;
                    return (
                      <text
                        key={`lbl-${prov.id}`}
                        x={pt.x}
                        y={pt.y - 12 * invScale}
                        textAnchor="middle"
                        fontSize={9.5 * invScale}
                        strokeWidth={3.4 * invScale}
                        strokeLinejoin="round"
                        style={{paintOrder: 'stroke'}}
                        className={
                          isFocused
                            ? 'pointer-events-none fill-cyan-950 stroke-white font-semibold dark:fill-sky-100 dark:stroke-slate-950'
                            : 'pointer-events-none fill-slate-800 stroke-white/95 font-medium dark:fill-slate-100 dark:stroke-slate-950/95'
                        }
                      >
                        {getLocalizedText(prov.name, locale)}
                      </text>
                    );
                  })
                : null}

            {/* Optional target coordinate marker */}
            {targetPoint ? (
              <g transform={`translate(${targetPoint.x}, ${targetPoint.y})`}>
                <circle
                  r={10 * invScale}
                  className="fill-rose-500/15 stroke-rose-600 dark:stroke-rose-400"
                  strokeWidth={1.5 * invScale}
                />
                <circle r={3.5 * invScale} className="fill-rose-600 dark:fill-rose-400" />
              </g>
            ) : null}
          </g>
        </svg>

        {/* Live County Hover Readout */}
        {showingCounties && hoveredCounty ? (
          <div className="pointer-events-none absolute top-3 start-3 max-w-[260px] rounded-lg border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-xs dark:border-slate-700 dark:bg-slate-900/95">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {isFa ? hoveredCounty.fullNameFa : hoveredCounty.nameEn}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {getProvinceById(hoveredCounty.provinceId)
                ? getLocalizedText(getProvinceById(hoveredCounty.provinceId)!.name, locale)
                : hoveredCounty.provinceId}
            </p>
            <p className="mt-1.5 tabular-nums text-slate-700 dark:text-slate-200">
              {formatNumberForLocale(hoveredCounty.total, locale)} {isFa ? 'نقطه' : 'POIs'}
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
              {formatNumberForLocale(hoveredCounty.provinceSharePct, locale)}%{' '}
              {isFa ? 'از استان' : 'of prov'}
            </p>
            <p className="mt-0.5 tabular-nums">
              <span className="font-medium text-rose-700 dark:text-rose-400">
                {formatNumberForLocale(hoveredCounty.missingCount, locale)}/
                {formatNumberForLocale(10, locale)} {isFa ? 'غایب' : 'missing'}
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {formatNumberForLocale(hoveredCounty.scarceCount, locale)} {isFa ? 'کم‌تعداد' : 'scarce'}
              </span>
            </p>
          </div>
        ) : !showingCounties && hoveredProvince ? (
          <div className="pointer-events-none absolute top-3 start-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-xs dark:border-slate-700 dark:bg-slate-900/95">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {getLocalizedText(hoveredProvince.name, locale)}
            </p>
            <p className="mt-0.5 tabular-nums text-slate-600 dark:text-slate-300">
              {isFa ? 'در نقشه:' : 'Loaded:'}{' '}
              {formatNumberForLocale(loadedProvinceCounts.get(hoveredProvince.id) ?? 0, locale)}
              {nationalStats ? (
                <>
                  <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                  {isFa ? 'کل OSM:' : 'Full OSM:'}{' '}
                  {formatNumberForLocale(nationalStats.byProvince[hoveredProvince.id] ?? 0, locale)}
                </>
              ) : null}
            </p>
          </div>
        ) : null}

        {/* Zoom Controls */}
        <div className="absolute top-3 end-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(8, Number((z * 1.3).toFixed(2))))}
            aria-label={isFa ? 'بزرگ‌نمایی نقشه' : 'Zoom in'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-xs hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z / 1.3).toFixed(2))))}
            aria-label={isFa ? 'کوچک‌نمایی نقشه' : 'Zoom out'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-xs hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={isFa ? 'بازنشانی نمای نقشه' : 'Reset map view'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-xs hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Footer legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {showingCounties && choroplethMode === 'gaps' ? (
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-900" />
              {isFa ? '۰ غایب' : '0 missing'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-200 dark:bg-amber-800" />
              {isFa ? '۱ غایب / کم‌تعداد' : '1 missing / scarce'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-200 dark:bg-rose-900" />
              {isFa ? '۲–۳ غایب' : '2–3 missing'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-400 dark:bg-rose-600" />
              {isFa ? '۴+ غایب' : '4+ missing'}
            </span>
          </div>
        ) : (
          <span>
            {showingCounties
              ? isFa
                ? 'مرز ۴۲۹ شهرستان: OCHA COD-AB (آذر ۱۴۰۵) · برای درصد اصناف و کمبودها روی هر شهرستان کلیک کنید'
                : '429 county polygons: OCHA COD-AB (Dec 2026) · Click any county for category % & gaps'
              : provinceBoundaries
                ? isFa
                  ? 'مرز ۳۱ استان: © OpenStreetMap contributors (ODbL 1.0) · برای فیلتر، روی هر استان کلیک کنید'
                  : '31 province polygons: © OpenStreetMap contributors (ODbL 1.0) · Click any province to filter'
                : isFa
                  ? 'مرز کشور: Natural Earth 50m (آفلاین) · نقاط خاکستری: مراکز ۳۱ استان'
                  : 'Country border: Natural Earth 50m (offline) · Gray dots: 31 province capitals'}
          </span>
        )}
        <span dir="ltr" className="font-mono text-[11px] tabular-nums">
          {hoverCoord
            ? `${hoverCoord.latitude.toFixed(4)}, ${hoverCoord.longitude.toFixed(4)}`
            : `zoom ${zoom.toFixed(1)}×`}
        </span>
      </div>
    </div>
  );
}
