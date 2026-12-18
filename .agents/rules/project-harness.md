---
trigger: always_on
---

# Sentinel NYC — Project Harness Rules

## Key Subsystems (Trigger Spec Kit SDD for Multi-File Changes)
- `frontend/src/engines/` — WebGL2 map engine (`MapLibreDeckEngine.tsx`, `mapStyle.ts`) combining pure OSM Dark MapLibre GL JS MVT with interleaved deck.gl v9 layers (`HeatmapLayer`, `HexagonLayer`, `GeoJsonLayer`, `ScatterplotLayer`, `ColumnLayer`) and 3-point PBR lighting
- `frontend/src/api/gisClient.ts` — Client-side GeoJSON loader (`public/data/{overview,crimes,buildings}.json`) and metric walk-radius safety scoring with Day/Night split
- `frontend/src/data/nycPrecincts.ts` — Official NYC Open Data NYPD Precincts (`y76i-bdw7`) loader with embedded Manhattan fallback
- `frontend/src/components/` — Auto-looping 6-chapter `StoryTour`, slim `TopBar` (4-mode switcher), compact `Sidebar`, `IncidentInspector`, collapsible `TimelineScrubber` pill

## Deterministic Guardrails & Automated Testing
Note: On Windows PowerShell, use `npm.cmd` (ExecutionPolicy blocks `npm.ps1`).
- **Frontend typecheck**: `cd frontend; npm.cmd run typecheck`
- **Frontend build**: `cd frontend; npm.cmd run build`

## Visual Verification
- Start the dev server via `./dev.sh` or `cd frontend; npm.cmd run dev` (`http://localhost:5173`).
- Verify auto-playing StoryMap loop, smooth 2D/3D mode transitions, official NYPD precinct choropleth, Day/Night walk-safety split, and zero console/network errors.

## Repo-Specific Pitfalls
- Always dispose WebGL contexts on React 19 StrictMode unmount/remount (`map.remove()`).
- Keep coordinate order strictly `[longitude, latitude]` (WGS84 / EPSG:4326) everywhere.
