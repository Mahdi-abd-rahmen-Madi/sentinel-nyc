# Sentinel NYC — 3D Spatiotemporal Urban Safety Intelligence

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MapLibre GL JS](https://img.shields.io/badge/MapLibre_GL-5.1-396CB2?logo=maplibre&logoColor=white)](https://maplibre.org/)
[![deck.gl](https://img.shields.io/badge/deck.gl-9.1-701A75)](https://deck.gl/)
[![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub_Pages-10B981?logo=github)](https://pages.github.com/)

> Zero-server, GPU-accelerated New York City spatiotemporal safety intelligence built with **MapLibre GL JS 5**, **deck.gl 9**, **React 19**, and **official NYC Open Data**—featuring an auto-playing 6-chapter **StoryMap**, 4 analytical cartography modes, 3D proximity-tinted Midtown architecture, and sub-millisecond **Day vs. Night** walk-radius safety scoring.

![Sentinel NYC 3D Urban Safety Intelligence](docs/demo.png)

---

## Why This Project Stands Out

- **Auto-Playing Story-First Experience (`StoryTour.tsx`):** Opens directly onto a full-bleed OSM Dark Manhattan map with a 6-chapter looping StoryMap that choreographs camera angles, day/night time windows, visualization modes, and walk-radius scoring before unlocking Explorer Mode.
- **4 Analytical Cartography Modes (`1`–`4`):**
  - **KDE Heatmap** — High-contrast crimson-to-gold Kernel Density Estimation draped beneath crisp OSM Dark street arteries.
  - **3D Hexbin Grid** — PBR-lit uniform 180m WebGL2 hexagonal columns eliminating irregular district bias.
  - **Precinct Choropleth** — Official NYC Open Data NYPD Precinct boundaries (`y76i-bdw7`) normalized per 10,000 residents.
  - **3D Buildings & Pins** — 3,000 Midtown extruded building footprints tinted dynamically by proximity risk + clickable street pulses and slender felony light needles.
- **Live Walk-Radius Safety Score with Day vs. Night Split:** Click any Manhattan corner to compute a 3-, 5-, or 10-minute metric walk buffer, `0–100` safety score (`A–F` radial gauge), hourly-normalized **Day (`06–20h`) vs. Night (`20–06h`)** grades, and top local offenses.
- **Zero-Server Static Architecture:** Everything runs client-side at 60 FPS with shareable URL deep links (`?explore=1&mode=choropleth&severity=felony&hours=20-23`) and automatic GitHub Pages deployment.

---

## Architecture Overview

```mermaid
flowchart LR
  User["Browser (WebGL2 · 60 FPS)"] --> App["React 19 + TypeScript\n(StoryTour + Minimal Explorer HUD)"]
  App --> Engine["MapLibre GL JS 5 + deck.gl 9\n(Interleaved Depth Buffer + 3-Point PBR Light)"]
  App --> Spatial["Client Spatial Engine\n(frontend/src/api/gisClient.ts)"]
  Spatial --> Data["Embedded NYC Datasets\n(2,500 NYPD Incidents + 3,000 3D Buildings)"]
  Engine --> Tiles["OpenFreeMap OSM Dark MVT"]
  Engine --> OpenData["NYC Open Data API\n(Official NYPD Precincts y76i-bdw7)"]
```

---

## Quickstart

```bash
./dev.sh
```
Or manually:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Keyboard Shortcuts
- `←` / `→` — Navigate StoryMap chapters
- `Esc` — Exit StoryMap into Explorer Mode (or close Incident Inspector)
- `1` `2` `3` `4` — Switch between KDE, 3D Hexbins, Precinct Choropleth, and 3D Blocks
- `Space` — Play / pause 24-hour circadian sweep

---

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml):
1. Push to GitHub (e.g., `sentinel-nyc`).
2. Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Every push to `main` builds `frontend/` and publishes the live interactive demo automatically.

---

## Verification Commands

```powershell
cd frontend
npm.cmd run typecheck
npm.cmd run build
```
