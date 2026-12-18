# Feature Specification: 002 — Real NYC GIS Data (NYPD Crime, Buildings, Live Aircraft)

**Created**: 2026-12-10
**Status**: In Progress

## Goal
Replace the synthetic San Francisco demo data with real-world **New York City** geospatial datasets across all three WebGL engines (`MapLibre + deck.gl`, `MapLibre + Three.js / GLSL`, `CesiumJS 3D Globe`):
1. **NYPD Crime Incidents (Points)** — Real NYPD Complaint Data Current (YTD) from NYC Open Data (`5uac-w243`), filtered to Manhattan / Lower-Midtown NYC with real offense descriptions (`ofns_desc`), severity (`FELONY`, `MISDEMEANOR`, `VIOLATION`), borough, date, and premise type.
2. **Real NYC 3D Building Footprints (Polygons)** — Real building footprints & roof heights (`height_roof` converted ft → m) from NYC Open Data (`5zhs-2jue`) across Midtown & Lower Manhattan.
3. **Real-Life Aircraft Movements (Arcs / Live Flights)** — Real-time ADS-B aircraft states over NYC airspace (`40.50..40.98, -74.30..-73.60`) from **OpenSky Network** (`opensky-network.org/api/states/all`), projected into 3D flight trajectory vectors (`callsign`, `origin_country`, `altitude_m`, `velocity_mps`, `heading_deg`), with a cached baseline in `backend/data/` and a live refresh endpoint (`POST /api/gis/flights/refresh`).

## Functional Requirements
- **FR-1**: Store downloaded real NYC snapshots under `backend/data/` (`nyc_buildings.json`, `nypd_crime.json`, `nyc_flights.json`) via a reproducible fetch script (`backend/scripts/fetch_nyc_data.py`).
- **FR-2**: Update NYC camera presets: Midtown Manhattan (Empire State / Bryant Park), Lower Manhattan & Financial District (WTC), and NYC Metro Airspace Overview (Manhattan + JFK/LGA/EWR).
- **FR-3**: Add `POST /api/gis/flights/refresh` to fetch live OpenSky Network aircraft over NYC on demand (falling back cleanly to the cached snapshot if OpenSky rate-limits).
- **FR-4**: Update frontend sidebar labels, legend colors (Felony/Misdemeanor/Violation), hover tooltips (offense + date, building height + year built, flight callsign + altitude + speed), and a "Refresh Live Flights" button.

## Verification Criteria
- `uv run ruff check .` and `uv run pytest` pass in `backend/`.
- `npm.cmd run typecheck` and `npm.cmd run build` pass in `frontend/`.
- Visual verification in Chrome DevTools confirms real NYC basemap, real Manhattan 3D buildings, real NYPD crime heatmap/hexbin/points, and real OpenSky flight arcs with zero console errors.
