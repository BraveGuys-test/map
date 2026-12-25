# MAPINTEL IR — Phase 0: Foundation & Iran Configuration

MAPINTEL IR is an Iran-focused Geographic and Market Intelligence Platform designed for researchers, students, entrepreneurs, business owners, market analysts, and organizations.

Phase 0 establishes the modular architecture, data-driven Iran configuration, Persian-first RTL/LTR interface, Persian text normalization utilities, provider-neutral data contracts, bilingual category definitions, and documentation — with **zero fabricated business datasets, zero fake metrics, and zero external API connections**.

## Tech Stack

- React 19 + TypeScript (strict mode)
- Vite + Tailwind CSS v4
- React Router v7
- Zustand (persisted UI preferences)
- Zod (runtime schema validation)
- Vitest + React Testing Library

## Quick Start

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — start the development server on port 3000
- `npm run build` — build production assets into `dist/`
- `npm run preview` — preview the production build locally
- `npm run typecheck` / `npm run lint` — run strict TypeScript type checking (`tsc --noEmit`)
- `npm run test` — run unit and integration tests via Vitest
- `npm run format:check` — verify code formatting with Prettier

## Repository Structure

```text
src/                     # Active Vite web application entry (see ADR-001)
  app/                   # AppRoot and router
  pages/                 # Route views (Dashboard, Explore, Businesses, etc.)
  layouts/               # AppShell (RTL/LTR sidebar, top bar, footer)
  components/            # Reusable UI primitives and ErrorBoundary
  modules/               # Feature module folders matching long-term roadmap
  providers/             # Disabled Phase 0 provider adapter registry
  services/              # Read-only facade connecting UI to packages/*
  store/                 # Zustand preference store
  hooks/                 # useI18n and useDocumentSync
  lib/                   # Translation dictionaries and navigation config
  types/                 # Shared UI types
packages/                # Modular, framework-agnostic domain packages
  shared/                # DataIntegrityStatus, localization, Jalali date formatting
  country-config/        # Data-driven country configuration schema & IR registry
  business-schema/       # Zod schemas for records, regions, provenance, confidence
  category-registry/     # 10 bilingual category group definitions (zero records)
  provider-contracts/    # Provider-neutral interface & disabled source stubs
  data-normalizer/       # Persian text normalization (display vs search separation)
  geo-engine/            # Bounds check & honest boundary availability contract
  analytics-engine/      # Honest unavailable-analysis contract helpers
data/
  countries/ir.json
  categories/category-groups.json
  sources/iran-sources.json
docs/
  product/
  architecture/
  data/
  decisions/
tests/
  unit/
  integration/
  e2e/
```

## Documentation Index

- [Product Overview](docs/product/PRODUCT_OVERVIEW.md)
- [Phase Roadmap](docs/product/PHASE_ROADMAP.md)
- [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Architecture Decisions](docs/architecture/DECISIONS.md)
- [Iran Candidate Data Sources](docs/data/IRAN_DATA_SOURCES.md)
