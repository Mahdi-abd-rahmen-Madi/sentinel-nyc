# WebGL GIS Playground Constitution

## Core Principles

### I. Multi-Engine Geospatial Parity
All three WebGL mapping engines — **MapLibre GL JS + deck.gl**, **MapLibre GL JS + Three.js / Custom WebGL**, and **CesiumJS** — consume the same canonical GeoJSON / spatial API contracts from the FastAPI backend (`backend/app/`). Shared coordinate conventions (WGS84 `EPSG:4326`, `[lon, lat]` ordering, metric heights in meters) MUST be preserved across backend serializers and frontend adapters.

### II. Clean Layer & Engine Isolation
- `backend/` owns geospatial data generation, Shapely spatial operations (bbox filtering, buffering, spatial queries), and typed Pydantic/GeoJSON schemas.
- `frontend/src/engines/` isolates each WebGL engine (`MapLibreDeckEngine`, `MapLibreThreeEngine`, `CesiumEngine`) behind a shared viewport & layer-state interface so switching engines never leaks WebGL contexts, event listeners, or animation frames.
- Every WebGL engine MUST clean up its GPU resources (`map.remove()`, `viewer.destroy()`, `renderer.dispose()`, `cancelAnimationFrame`) on unmount.

### III. Graph-First Understanding & Spec-Driven Delivery
- Navigate the codebase via `graphify query` / `graphify explain` before reading raw files once `graphify-out/graph.json` is built, and refresh with `graphify update .` after structural changes.
- Multi-file features and new GIS engines or spatial endpoints MUST follow the Spec Kit workflow (`speckit-specify` → `speckit-plan` → `speckit-tasks` → `speckit-implement` → `speckit-converge`) under `.specify/specs/`.

### IV. Deterministic Verification & Visual QA
No feature or bug fix is complete until all automated checks pass and the live WebGL canvas is visually verified:
- **Backend**: `uv run ruff check .` and `uv run pytest` in `backend/`
- **Frontend**: `npm.cmd run typecheck` (`tsc --noEmit`) and `npm.cmd run build` in `frontend/`
- **Visual**: Open the running app in Chrome DevTools, verify each WebGL engine renders without WebGL context loss, console errors, or failed API requests.

### V. Clean Commits & No Secrets
Never commit `.venv/`, `node_modules/`, `frontend/dist/`, `frontend/public/cesium/`, `.env`, or `graphify-out/cache/`. Keep `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` up to date.

## Governance
- **Version**: 1.0.0
- **Ratified**: 2026-12-10
- **Last Amended**: 2026-12-10
- Amendments require updating this file and keeping `.agents/rules/project-harness.md` aligned.
