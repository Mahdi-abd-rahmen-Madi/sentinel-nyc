# Feature Specification: 001 — Multi-Engine WebGL GIS Playground

**Created**: 2026-12-10
**Status**: In Progress

## Goal
Build a React 19 + FastAPI interactive GIS sandbox that lets the user explore and compare three WebGL mapping stacks side-by-side against the same canonical geospatial datasets:
1. **MapLibre GL JS + deck.gl** — Vector basemap + GPU-accelerated layers (GeoJSON, 3D Extruded Polygons, Hexagon aggregation, Heatmap, Animated Arcs).
2. **MapLibre GL JS + Three.js / Custom WebGL** — Custom `CustomLayerInterface` integrating a live Three.js 3D scene and animated GLSL radar/pulse shader directly into MapLibre's WebGL projection matrix.
3. **CesiumJS 3D Globe** — Full 3D WGS84 ellipsoid globe rendering the same GeoJSON buildings, points, and arc corridors with smooth camera fly-to presets.

## Functional Requirements
- **FR-1 (FastAPI GIS Backend)**:
  - `GET /api/health` — Health & engine status.
  - `GET /api/gis/datasets` — Metadata for available datasets and city presets.
  - `GET /api/gis/buildings` — GeoJSON FeatureCollection of 3D building footprints (`height`, `category`, `name`, `color`), supporting optional `bbox=minLon,minLat,maxLon,maxLat`.
  - `GET /api/gis/points` — GeoJSON FeatureCollection of dense sensor/POI points (`weight`, `category`, `elevation`, `label`) for Heatmap, Hexagon, and 3D point visualization.
  - `GET /api/gis/arcs` — Origin-destination geospatial flow corridors (`source`, `target`, `volume`, `label`) for deck.gl `ArcLayer` and Cesium polylines.
  - `POST /api/gis/buffer` — Uses Shapely to compute a metric buffer polygon around a `[lon, lat]` point (`radius_m`) and returns both the buffer GeoJSON and the count/list of intersecting features.
- **FR-2 (React 19 Multi-Engine Frontend)**:
  - Instant switcher between **MapLibre + deck.gl**, **MapLibre + Three.js / GLSL**, and **CesiumJS 3D Globe**.
  - Shared interactive layer panel: toggle GeoJSON buildings (3D extrusion), Sensor Points, deck.gl Hexagon, deck.gl Heatmap, deck.gl Arcs, and Custom GLSL/Three.js Beacon.
  - Live style & camera controls: pitch, bearing, extrusion height scale, hex radius, heatmap intensity, and click-to-buffer spatial query against `/api/gis/buffer`.
  - Clean WebGL resource disposal on engine switch and React 19 StrictMode remount.

## Verification Criteria
- `uv run ruff check .` and `uv run pytest` pass in `backend/`.
- `npm.cmd run typecheck` and `npm.cmd run build` pass in `frontend/`.
- All three WebGL engines render cleanly in Chrome DevTools with zero console errors and zero failed API calls.
