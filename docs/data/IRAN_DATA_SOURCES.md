# Iran Candidate Data Sources

> **Phase 0 Status:** No external provider is connected. The full Iran PBF extract has **not** been downloaded. No connections are made to Overpass API, Google APIs, or commercial services.

All future dataset imports must retain source provenance (`sourceId`, `providerName`, `license`, `attributionText`, `retrievedAtIso`, and optional `datasetVersion`).

---

## 1. OpenStreetMap (OSM)

- **Information provided:** Community-mapped points of interest (POIs), road networks, buildings, land use, and urban amenities across Iran.
- **Intended use:** Baseline business/amenity discovery, spatial context, and cross-source validation.
- **License & attribution:** Open Database License (`ODbL 1.0`). Visible attribution to `© OpenStreetMap contributors` is required for public displays and derived databases.
- **Known limitations:** Uneven coverage between major cities (e.g., Tehran, Mashhad, Isfahan, Shiraz) and smaller towns/rural areas; inconsistent Persian naming, mixed Arabic/Persian Yeh/Kaf characters, and incomplete business metadata.
- **Refresh strategy:** Planned scheduled batch ingestion after architecture review. Live Overpass API calls are disabled in Phase 0.
- **Integration status:** `DISABLED_PHASE_0` (`SOURCE_UNAVAILABLE`).

## 2. Geofabrik Iran Extracts

- **Information provided:** Pre-packaged regional OpenStreetMap snapshots covering Iran (`.osm.pbf` and derived shapefile formats where available).
- **Intended use:** Reproducible offline bulk ingestion, spatial indexing, and regional aggregation without hammering live Overpass endpoints.
- **License & attribution:** `ODbL 1.0` (derived from OpenStreetMap). Attribution required.
- **Known limitations:** Large binary PBF download unsuitable for direct browser parsing; requires an offline ETL pipeline and versioned storage before web consumption.
- **Refresh strategy:** Planned monthly or quarterly snapshot ingestion with file checksums and retrieval timestamps. **Not downloaded in Phase 0.**
- **Integration status:** `DISABLED_PHASE_0` (`SOURCE_UNAVAILABLE`).

## 3. OCHA / Humanitarian Data Exchange (HDX) Administrative Boundaries

- **Information provided:** Standardized polygon boundaries for Iran administrative divisions (typically country ADM0, provinces ADM1, and counties ADM2).
- **Intended use:** Official-style geographic grouping, choropleth coverage summaries, and region-level filtering.
- **License & attribution:** Typically Creative Commons Attribution (`CC BY` / dataset-specific terms on HDX). Verify exact license metadata before each import.
- **Known limitations:** International boundary releases may lag recent domestic administrative subdivision changes or naming updates; requires Persian name mapping validation.
- **Refresh strategy:** Manual or periodic check whenever HDX publishes updated boundary releases.
- **Integration status:** `DISABLED_PHASE_0` (`SOURCE_UNAVAILABLE`).

## 4. User-Provided Datasets (CSV, JSON, GeoJSON)

- **Information provided:** Analyst-uploaded business lists, field survey results, internal branch inventories, and custom geographic layers.
- **Intended use:** Combining private or domain-specific research records with standardized MAPINTEL schemas and Persian normalization.
- **License & attribution:** User retains ownership and legal compliance responsibility for uploaded files.
- **Known limitations:** Variable column naming, unvalidated coordinates, inconsistent encodings (UTF-8 vs legacy Windows-1256), and unknown data freshness. Must pass strict Zod validation at import time.
- **Refresh strategy:** On-demand upload controlled by the user in Phase 1+.
- **Integration status:** `DISABLED_PHASE_0` (`SOURCE_UNAVAILABLE`).

## 5. Potential Future Providers

- **Information provided:** Licensed commercial POI catalogs, institutional directories, statistical census publications, or local mapping APIs compatible with Iranian geography.
- **Intended use:** Enriching completeness, business lifecycle status, and confidence scores via pluggable adapters conforming to `@packages/provider-contracts`.
- **License & attribution:** Subject to individual vendor agreements, redistribution rules, and regional compliance reviews.
- **Known limitations:** Potential API costs, restrictive caching/export licenses, and differing update cadences.
- **Refresh strategy:** Defined per provider adapter contract upon approval.
- **Integration status:** `PLANNED_ONLY` (`SOURCE_UNAVAILABLE`).
