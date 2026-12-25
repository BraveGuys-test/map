# Architecture Decision Records (ADRs)

## ADR-001: Keep Root `src/` as Active Vite Entry Instead of `apps/web/src/`

- **Status:** Accepted
- **Context:** The requested layout suggested `apps/web/src/`. However, the hosting container and Vite runtime expect `index.html`, `vite.config.ts`, and `src/main.tsx` at the repository root.
- **Decision:** Keep the active application entry under `src/` with the exact internal subdirectories (`app/`, `pages/`, `layouts/`, `components/`, `modules/`, `providers/`, `services/`, `store/`, `hooks/`, `lib/`, `types/`), while placing `packages/`, `data/`, `docs/`, and `tests/` at the root and wiring `@/*`, `@packages/*`, and `@data/*` aliases in `tsconfig.json`, `vite.config.ts`, and `vitest.config.ts`.
- **Consequences:** Preserves zero-breakage dev/build/preview execution inside the container while maintaining clean modular package separation.

## ADR-002: Strict TypeScript (`tsc --noEmit`) Over `typescript-eslint` in Phase 0

- **Status:** Accepted
- **Context:** The starter workspace ships TypeScript `^7.0.2`. At the time of setup, `typescript-eslint` declared peer compatibility for `typescript >=4.8.4 <6.1.0`.
- **Decision:** Keep the workspace's TypeScript `^7.0.2`, enable full strict compiler flags (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`), retain `"lint": "tsc --noEmit"`, and configure Prettier for consistent formatting without forcing a TypeScript downgrade.
- **Consequences:** Zero peer-dependency conflicts; revisit ESLint once `typescript-eslint` supports TypeScript 7.

## ADR-003: Zero Fabricated Data & Explicit Integrity Statuses

- **Status:** Accepted
- **Context:** Early-stage intelligence products risk misleading users with placeholder metrics or synthetic records.
- **Decision:** Never render invented business counts, scores, coverage percentages, or freshness dates. Render explicit `SOURCE_UNAVAILABLE` / `INSUFFICIENT_DATA` empty states and `—` placeholders until verified datasets are loaded.
- **Consequences:** Establishes analytical trust from Phase 0 onward.

## ADR-004: Display Text Separated from Normalized Search Text

- **Status:** Accepted
- **Context:** Persian records frequently contain Arabic Yeh (`ي`), Arabic Kaf (`ك`), mixed Persian/Arabic-Indic digits, diacritics, and inconsistent half-spaces (ZWNJ).
- **Decision:** `@packages/data-normalizer` always returns both `displayText` (original unaltered string) and `searchText` (normalized string). UI and provenance records must always render `displayText`.
- **Consequences:** Reliable search matching without corrupting official names or addresses.

## ADR-005: No Backend or External APIs in Phase 0

- **Status:** Accepted
- **Context:** External provider architecture, licensing, and refresh requirements must be reviewed before integrating live APIs or bulk extracts.
- **Decision:** All provider adapters use `createDisabledProviderAdapter` and return `SOURCE_UNAVAILABLE`.
- **Consequences:** Zero paid API exposure, zero rate-limit issues, and complete offline determinism in Phase 0.
