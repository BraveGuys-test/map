# MAPINTEL Product Overview

## Purpose

MAPINTEL is a Geographic and Market Intelligence Platform built to help general users, researchers, students, entrepreneurs, business owners, market analysts, and organizations understand commercial presence, geographic coverage, and market structure with strict data transparency.

## Phase 0 Scope

- **Country scope:** Iran (`IR`) only. The configuration layer is data-driven so additional countries can be added later without rewriting UI or core engines.
- **Language scope:** Persian (`fa-IR`, RTL) as default, with English (`en`, LTR) switching.
- **Calendar & time zone:** `Asia/Tehran`, Jalali/Persian display calendar in Persian locale, ISO 8601 internal storage across all schemas.
- **Data policy:** Zero fabricated businesses, counts, scores, percentages, or freshness timestamps.

## Data Integrity Principles

Every analytical result and record lookup distinguishes between four explicit states:

1. `FOUND` — Record exists in the currently loaded and attributed data sources.
2. `NOT_FOUND_IN_AVAILABLE_DATA` — Absent from loaded datasets; never proves nonexistence in the real world.
3. `INSUFFICIENT_DATA` — Available evidence cannot support a reliable conclusion.
4. `SOURCE_UNAVAILABLE` — No external provider or local dataset is connected.

## Long-Term Capabilities (Out of Scope for Phase 0)

- Business discovery and record search
- Interactive geographic exploration
- Category intelligence and coverage analysis
- Competitor intelligence and market gap discovery
- Explainable opportunity scoring
- Geographic scenario analysis and comparisons
- Provenance-backed reports and exports
