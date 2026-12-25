# MAPINTEL IR Phase Roadmap

## Phase 0 — Foundation & Iran Configuration (Completed)

- Modular packages, data-driven Iran (`IR`) configuration, strict TypeScript
- Persian-first RTL/LTR shell with light/dark themes
- Persian text normalization utility (`displayText` vs `searchText`)
- Zod schemas, 10 bilingual category definitions, and provider-neutral contracts

## Phase 1 — Data Ingestion & Administrative Boundaries (Completed)

- Client-side RFC-4180 CSV, JSON, and GeoJSON dataset importer with smart Persian/English column auto-mapping
- Zod validation, Iran bounding-box checks, duplicate candidate detection, and mandatory provenance form
- Blank CSV and GeoJSON import templates (zero fake business records)
- Local IndexedDB persistence with safe in-memory fallback
- Bundled Natural Earth 50m Iran outline (`ADM0`) and 31 real provincial capital reference coordinates

## Phase 2 — Interactive Map & Business Explorer (Completed)

- Offline-ready Mercator vector map of Iran with zoom/pan, pointer lat/lng readout, 31 province capitals, grid clustering, and clickable imported pins
- Business discovery catalog with Persian-normalized search, category/province/coordinate filters, honest `SOURCE_UNAVAILABLE` / `NOT_FOUND_IN_AVAILABLE_DATA` / `FOUND` states, and record detail drawer

## Phase 3 — Coverage, Market Intelligence Engines & Reports (Completed)

- Data Quality & Coverage engine (completeness, bounds, freshness, confidence breakdown)
- Competitor Intelligence engine (Haversine distances, concentric radius rings, density)
- Market Gap discovery with explicit `LOW_SAMPLE_WARNING` / `COVERAGE_DEPENDENT` caveats
- Explainable Opportunity Scoring with user-adjustable weights
- Geographic Scenario comparison and Category/Province comparison matrix
- Provenance-backed report snapshots with UTF-8 BOM CSV, GeoJSON, JSON, and print-ready PDF exports

## Optional Future Expansion

- Backend/server ETL pipeline for Geofabrik Iran PBF extracts and OCHA/HDX ADM1/ADM2 polygons
- Additional country configuration files under `data/countries/`
- Optional licensed external provider adapters implementing `@packages/provider-contracts`
