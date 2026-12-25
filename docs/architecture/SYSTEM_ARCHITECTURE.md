# MAPINTEL IR System Architecture

## Architectural Goals

1. **Country-extensible configuration:** Country-specific rules (`fa-IR`, RTL, `Asia/Tehran`, Jalali calendar, administrative hierarchy, bounding box) live in `data/countries/*.json` and are validated by `@packages/country-config`.
2. **Provider neutrality:** Intelligence engines depend exclusively on interfaces in `@packages/provider-contracts`, never directly on OpenStreetMap, Geofabrik, HDX, or commercial APIs.
3. **Display vs search text integrity:** Raw business names and addresses are preserved unchanged in `displayText`. Normalized Persian text used for matching and indexing lives separately in `searchText`.
4. **Honest absence handling:** All contracts encode `DataIntegrityStatus` (`FOUND`, `NOT_FOUND_IN_AVAILABLE_DATA`, `INSUFFICIENT_DATA`, `SOURCE_UNAVAILABLE`).

## Layer Boundaries

- `data/` — Static, versioned JSON definitions (`ir.json`, `category-groups.json`, `iran-sources.json`).
- `packages/` — Pure TypeScript domain modules with Zod validation and zero React/UI dependencies.
- `src/services/` and `src/providers/` — Read-only adapters translating package definitions for the web app.
- `src/store/` — Zustand store persisting locale, country code, and theme mode in `localStorage`.
- `src/layouts/`, `src/components/`, `src/pages/` — Accessible, responsive Persian/English UI shell.

## Date & Time Handling

- Internal timestamps and record metadata strictly use ISO 8601 (`toISOString()`).
- Display formatting converts ISO 8601 values to Persian/Jalali using `Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', ... })` when the active locale is `fa-IR`, and Gregorian when `en`.

## External Connections in Phase 0

No backend server, database, authentication, paid API, or external geodata connection is active in Phase 0. All candidate provider adapters return `SOURCE_UNAVAILABLE`.
