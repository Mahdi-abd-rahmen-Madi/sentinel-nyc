# Feature Specification: 003 — SENTINEL NYC Crime & Urban Safety Intelligence

**Created**: 2026-12-12
**Status**: In Progress

## Goal
Specialize the workspace into **SENTINEL NYC**, a focused spatiotemporal Crime & Urban Safety Intelligence platform powered by **MapLibre GL JS + deck.gl** (single primary WebGL2 engine) and **FastAPI + Shapely**.

## Functional Requirements
- **FR-1 (Rich NYPD Crime Dataset)**:
  - Ingest **2,500 real NYPD Complaint Data Current (YTD)** incidents (`5uac-w243`) across Midtown & Lower Manhattan (`40.700..40.780`, `-74.018..-73.955`) including `hour` (`0..23`), `time` (`HH:MM`), `date`, `offense` (`ofns_desc`), `sub_offense` (`pd_desc`), `category` (`felony`/`misdemeanor`/`violation`), `precinct` (`addr_pct_cd`), `premise` (`prem_typ_desc`), and `location_type` (`loc_of_occur_desc`).
  - Retain the 3,000 all-height monochrome Midtown Manhattan building footprints (`5zhs-2jue`) for 3D urban context.
- **FR-2 (FastAPI Safety Analytics API)**:
  - `GET /api/safety/overview` — Dataset counts, NYC neighborhood presets, top offense categories, and 24-hour crime distribution histogram.
  - `GET /api/safety/crimes` — Canonical GeoJSON FeatureCollection of all NYPD incidents (supports optional `bbox`, `severity`, `offense`, `hour_min`, `hour_max`).
  - `GET /api/safety/buildings` — Canonical GeoJSON FeatureCollection of 3,000 Midtown Manhattan building footprints.
  - `POST /api/safety/walk-score` — Given `[lon, lat]` and `walk_minutes` (`3`, `5`, `10`, or custom `radius_m`), uses Shapely `STRtree` to compute a **0–100 Safety Score**, Risk Grade (`A`–`F`), severity breakdown, day/night split, top 5 offenses, top premises, nearest precinct, and the walk-radius GeoJSON polygon.
- **FR-3 (Single-Engine MapLibre + deck.gl GPU Frontend)**:
  - Remove `CesiumEngine.tsx`, `MapLibreThreeEngine.tsx`, and unused `cesium`/`three` packages to streamline the bundle and architecture.
  - Use deck.gl GPU layers (`GeoJsonLayer` 3D buildings, `HeatmapLayer`, `HexagonLayer`, `ScatterplotLayer`, `GeoJsonLayer` walk-radius zone) with client-side + GPU-fast filtering by **Severity**, **Offense**, and **24-Hour Time-of-Day Scrubber** (with Play/Pause animation).
  - Include an interactive **Walk-Radius Safety Card**, **24-Hour Circadian Histogram & Scrubber**, and **Incident Inspector** on point click.

## Verification Criteria
- `uv run ruff check .` and `uv run pytest` pass in `backend/`.
- `npm.cmd run typecheck` and `npm.cmd run build` pass in `frontend/`.
- Visual QA in Chrome DevTools verifies zero console errors, zero failed network requests, interactive timeline scrubbing, severity/offense filters, and walk-radius safety scoring.
