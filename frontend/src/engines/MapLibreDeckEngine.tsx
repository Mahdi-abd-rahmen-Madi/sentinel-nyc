import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { AmbientLight, DirectionalLight, LightingEffect, type Layer } from "@deck.gl/core";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { ColumnLayer, GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers";
import { HeatmapLayer, HexagonLayer } from "@deck.gl/aggregation-layers";
import type { StoryCamera } from "../components/StoryTour";
import {
  FALLBACK_MANHATTAN_PRECINCTS,
  loadManhattanPrecincts,
  type PrecinctZone,
} from "../data/nycPrecincts";
import type {
  BuildingProperties,
  CameraPreset,
  CrimeProperties,
  GeoJSONFeature,
  StyleControls,
  VizMode,
  WalkScoreResponse,
} from "../types/gis";
import { hexToRgba, SENTINEL_OSM_DARK_STYLE } from "./mapStyle";

const BUILDINGS_LAYER_ID = "nyc-3d-buildings";

const UNDER_BUILDINGS = { beforeId: BUILDINGS_LAYER_ID } as Record<string, unknown>;
const UNDER_ROADS = { beforeId: "osm-dark-roads-minor" } as Record<string, unknown>;
const UNDER_LABELS = { beforeId: "osm-dark-road-labels" } as Record<string, unknown>;

const LIGHTING_EFFECT = new LightingEffect({
  ambientLight: new AmbientLight({
    color: [186, 208, 240],
    intensity: 1.05,
  }),
  mainLight: new DirectionalLight({
    color: [255, 244, 232],
    intensity: 2.1,
    direction: [-1.2, -1.8, -2.2],
  }),
  rimLight: new DirectionalLight({
    color: [96, 165, 250],
    intensity: 0.85,
    direction: [1.8, 1.2, -1.0],
  }),
});

const BUILDING_MATERIAL = {
  ambient: 0.34,
  diffuse: 0.72,
  shininess: 48,
  specularColor: [90, 125, 175] as [number, number, number],
};

const KDE_COLOR_RANGE: [number, number, number, number][] = [
  [127, 29, 29, 155],
  [185, 28, 28, 205],
  [220, 38, 38, 230],
  [249, 115, 22, 245],
  [250, 204, 21, 252],
  [254, 249, 195, 255],
];

const HEX_COLOR_RANGE: [number, number, number][] = [
  [127, 29, 29],
  [185, 28, 28],
  [220, 38, 38],
  [249, 115, 22],
  [250, 204, 21],
  [254, 240, 138],
];

function gradeToRgba(grade: WalkScoreResponse["risk_grade"]): {
  fill: [number, number, number, number];
  stroke: [number, number, number, number];
  buildingBase: [number, number, number];
  buildingTop: [number, number, number];
} {
  if (grade === "A" || grade === "B") {
    return {
      fill: [16, 185, 129, 36],
      stroke: [52, 211, 153, 245],
      buildingBase: [6, 95, 70],
      buildingTop: [52, 211, 153],
    };
  }
  if (grade === "C") {
    return {
      fill: [245, 158, 11, 40],
      stroke: [251, 191, 36, 245],
      buildingBase: [120, 53, 15],
      buildingTop: [251, 191, 36],
    };
  }
  return {
    fill: [239, 68, 68, 40],
    stroke: [248, 113, 113, 245],
    buildingBase: [127, 29, 29],
    buildingTop: [248, 113, 113],
  };
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    lerpChannel(a[0], b[0], clamped),
    lerpChannel(a[1], b[1], clamped),
    lerpChannel(a[2], b[2], clamped),
  ];
}

function choroplethColor(norm: number): [number, number, number, number] {
  const t = Math.max(0, Math.min(1, norm));
  let rgb: [number, number, number];
  if (t < 0.25) {
    rgb = lerpRgb([30, 41, 59], [127, 29, 29], t / 0.25);
  } else if (t < 0.55) {
    rgb = lerpRgb([127, 29, 29], [220, 38, 38], (t - 0.25) / 0.3);
  } else if (t < 0.82) {
    rgb = lerpRgb([220, 38, 38], [249, 115, 22], (t - 0.55) / 0.27);
  } else {
    rgb = lerpRgb([249, 115, 22], [250, 204, 21], (t - 0.82) / 0.18);
  }
  return [rgb[0], rgb[1], rgb[2], 195];
}

function computePolygonCentroid(geometry: GeoJSONFeature["geometry"]): [number, number] {
  const rings = geometry.coordinates as number[][][];
  const ring = rings?.[0];
  if (!ring || ring.length === 0) return [-73.9855, 40.7545];
  let sumLon = 0;
  let sumLat = 0;
  for (const pt of ring) {
    sumLon += pt[0];
    sumLat += pt[1];
  }
  return [sumLon / ring.length, sumLat / ring.length];
}

interface IndexedBuilding {
  feature: GeoJSONFeature<BuildingProperties>;
  lon: number;
  lat: number;
}

interface PrecinctChoroplethProps {
  precinct: string;
  name: string;
  population: number;
  incidents: number;
  felonies: number;
  ratePer10k: number;
  norm: number;
}

interface MapLibreDeckEngineProps {
  vizMode: VizMode;
  storyCamera: StoryCamera | null;
  buildings: GeoJSONFeature<BuildingProperties>[];
  filteredCrimes: GeoJSONFeature<CrimeProperties>[];
  controls: StyleControls;
  activePreset: CameraPreset;
  presetVersion: number;
  walkScore: WalkScoreResponse | null;
  selectedCrime: GeoJSONFeature<CrimeProperties> | null;
  onMapClick: (lon: number, lat: number) => void;
  onSelectCrime: (crime: GeoJSONFeature<CrimeProperties>) => void;
  onHoverInfo: (info: string | null) => void;
}

export function MapLibreDeckEngine({
  vizMode,
  storyCamera,
  buildings,
  filteredCrimes,
  controls,
  activePreset,
  presetVersion,
  walkScore,
  selectedCrime,
  onMapClick,
  onSelectCrime,
  onHoverInfo,
}: MapLibreDeckEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const clickCbRef = useRef(onMapClick);
  const selectCrimeRef = useRef(onSelectCrime);
  const hoverCbRef = useRef(onHoverInfo);
  const crimeClickedFlagRef = useRef(false);

  const [precinctZones, setPrecinctZones] = useState<PrecinctZone[]>(FALLBACK_MANHATTAN_PRECINCTS);

  clickCbRef.current = onMapClick;
  selectCrimeRef.current = onSelectCrime;
  hoverCbRef.current = onHoverInfo;

  const is3DMode = vizMode === "hexbin" || vizMode === "buildings";

  // Load real official NYC Open Data NYPD Precinct boundaries (falls back seamlessly if offline)
  useEffect(() => {
    let cancelled = false;
    loadManhattanPrecincts().then((zones) => {
      if (!cancelled) setPrecinctZones(zones);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const cappedDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const initialCam = storyCamera ?? {
      center: [activePreset.lon, activePreset.lat] as [number, number],
      zoom: is3DMode ? activePreset.zoom : 13.1,
      pitch: is3DMode ? controls.pitch : 0,
      bearing: is3DMode ? controls.bearing : -12,
    };

    const map = new maplibregl.Map({
      container,
      style: SENTINEL_OSM_DARK_STYLE,
      center: initialCam.center,
      zoom: initialCam.zoom,
      pitch: initialCam.pitch,
      bearing: initialCam.bearing,
      maxPitch: 75,
      pixelRatio: cappedDpr,
      canvasContextAttributes: { antialias: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");

    const overlay = new MapboxOverlay({
      interleaved: true,
      effects: [LIGHTING_EFFECT],
      layers: [],
    });

    map.addControl(overlay as unknown as maplibregl.IControl);

    map.on("click", (ev) => {
      if (crimeClickedFlagRef.current) {
        crimeClickedFlagRef.current = false;
        return;
      }
      clickCbRef.current(ev.lngLat.lng, ev.lngLat.lat);
    });

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      hoverCbRef.current(null);
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Adapt MapLibre 3D buildings & street-grid contrast to the active visualization mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyModeStyling = () => {
      if (map.getLayer(BUILDINGS_LAYER_ID)) {
        map.setLayoutProperty(BUILDINGS_LAYER_ID, "visibility", is3DMode ? "visible" : "none");
        map.setPaintProperty(
          BUILDINGS_LAYER_ID,
          "fill-extrusion-opacity",
          vizMode === "hexbin" ? 0.5 : 0.94,
        );
        map.setPaintProperty(BUILDINGS_LAYER_ID, "fill-extrusion-height", [
          "*",
          ["coalesce", ["get", "render_height"], 12],
          controls.extrusionScale,
        ]);
        map.setPaintProperty(BUILDINGS_LAYER_ID, "fill-extrusion-base", [
          "*",
          ["coalesce", ["get", "render_min_height"], 0],
          controls.extrusionScale,
        ]);
      }

      if (map.getLayer("osm-dark-roads-minor")) {
        map.setPaintProperty(
          "osm-dark-roads-minor",
          "line-color",
          vizMode === "kde"
            ? "rgba(203, 213, 225, 0.34)"
            : vizMode === "choropleth"
              ? "rgba(148, 163, 184, 0.28)"
              : "#131b29",
        );
      }
      if (map.getLayer("osm-dark-roads-major")) {
        map.setPaintProperty(
          "osm-dark-roads-major",
          "line-color",
          vizMode === "kde"
            ? "rgba(248, 250, 252, 0.78)"
            : vizMode === "choropleth"
              ? "rgba(226, 232, 240, 0.55)"
              : "#1e293b",
        );
      }
    };

    if (map.getLayer(BUILDINGS_LAYER_ID)) {
      applyModeStyling();
    } else {
      map.once("load", applyModeStyling);
    }
  }, [vizMode, is3DMode, controls.extrusionScale]);

  // StoryMap camera choreography
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !storyCamera) return;
    map.flyTo({
      center: storyCamera.center,
      zoom: storyCamera.zoom,
      pitch: storyCamera.pitch,
      bearing: storyCamera.bearing,
      duration: 900,
    });
  }, [storyCamera]);

  // Explorer mode camera adaptation when switching vizMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || storyCamera) return;

    if (vizMode === "kde") {
      map.easeTo({ center: [-73.989, 40.742], zoom: 13.1, pitch: 0, bearing: -12, duration: 650 });
    } else if (vizMode === "choropleth") {
      map.easeTo({ center: [-73.989, 40.738], zoom: 12.6, pitch: 0, bearing: -8, duration: 650 });
    } else if (vizMode === "hexbin") {
      map.easeTo({
        center: [activePreset.lon, activePreset.lat],
        zoom: 13.6,
        pitch: 50,
        bearing: -24,
        duration: 650,
      });
    } else {
      map.easeTo({
        center: [activePreset.lon, activePreset.lat],
        zoom: activePreset.zoom,
        pitch: activePreset.pitch,
        bearing: activePreset.bearing,
        duration: 650,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vizMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || storyCamera || presetVersion === 0) return;
    map.flyTo({
      center: [activePreset.lon, activePreset.lat],
      zoom: is3DMode ? activePreset.zoom : 13.8,
      pitch: is3DMode ? activePreset.pitch : 0,
      bearing: is3DMode ? activePreset.bearing : -12,
      duration: 750,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePreset, presetVersion]);

  const indexedBuildings = useMemo<IndexedBuilding[]>(
    () =>
      buildings.map((feature) => {
        const [lon, lat] = computePolygonCentroid(feature.geometry);
        return { feature, lon, lat };
      }),
    [buildings],
  );

  const buildingColorMap = useMemo(() => {
    const colorMap = new Map<string, [number, number, number, number]>();
    if (vizMode !== "buildings" || indexedBuildings.length === 0) return colorMap;

    const cellLat = 0.00082;
    const cellLon = 0.00108;
    const metersPerDegLat = 111_320.0;
    const metersPerDegLon = 111_320.0 * Math.cos((40.7545 * Math.PI) / 180);
    const radiusM = 115;
    const radiusSq = radiusM * radiusM;

    const grid = new Map<string, Array<{ lon: number; lat: number; risk: number }>>();
    for (const crime of filteredCrimes) {
      const [lon, lat] = crime.geometry.coordinates as [number, number];
      const gx = Math.floor(lon / cellLon);
      const gy = Math.floor(lat / cellLat);
      const key = `${gx}:${gy}`;
      const bucket = grid.get(key);
      const entry = { lon, lat, risk: crime.properties.risk_points ?? 1.5 };
      if (bucket) bucket.push(entry);
      else grid.set(key, [entry]);
    }

    const walkCenter = walkScore?.center;
    const walkRadiusSq = walkScore ? walkScore.radius_m * walkScore.radius_m : 0;
    const walkPalette = walkScore ? gradeToRgba(walkScore.risk_grade) : null;

    const scores = new Float32Array(indexedBuildings.length);
    let maxScore = 0;

    if (filteredCrimes.length > 0) {
      for (let i = 0; i < indexedBuildings.length; i += 1) {
        const b = indexedBuildings[i];
        const gx = Math.floor(b.lon / cellLon);
        const gy = Math.floor(b.lat / cellLat);
        let acc = 0;
        for (let dx = -1; dx <= 1; dx += 1) {
          for (let dy = -1; dy <= 1; dy += 1) {
            const bucket = grid.get(`${gx + dx}:${gy + dy}`);
            if (!bucket) continue;
            for (const pt of bucket) {
              const mx = (pt.lon - b.lon) * metersPerDegLon;
              const my = (pt.lat - b.lat) * metersPerDegLat;
              const distSq = mx * mx + my * my;
              if (distSq <= radiusSq) {
                const falloff = 1 - Math.sqrt(distSq) / radiusM;
                acc += pt.risk * falloff;
              }
            }
          }
        }
        scores[i] = acc;
        if (acc > maxScore) maxScore = acc;
      }
    }

    const normDiv = Math.max(4.5, maxScore * 0.62);

    for (let i = 0; i < indexedBuildings.length; i += 1) {
      const b = indexedBuildings[i];
      const hNorm = Math.min(1, (b.feature.properties.height || 14) / 180);

      if (walkCenter && walkPalette) {
        const mx = (b.lon - walkCenter[0]) * metersPerDegLon;
        const my = (b.lat - walkCenter[1]) * metersPerDegLat;
        if (mx * mx + my * my <= walkRadiusSq) {
          const [r, g, bl] = lerpRgb(walkPalette.buildingBase, walkPalette.buildingTop, hNorm);
          colorMap.set(b.feature.id, [r, g, bl, 245]);
          continue;
        }
      }

      const raw = scores[i];
      if (raw > 0.35) {
        const t = Math.min(1, raw / normDiv);
        let rgb: [number, number, number];
        if (t < 0.45) {
          rgb = lerpRgb([46, 26, 36], [194, 65, 12], t / 0.45);
        } else if (t < 0.8) {
          rgb = lerpRgb([194, 65, 12], [239, 68, 68], (t - 0.45) / 0.35);
        } else {
          rgb = lerpRgb([239, 68, 68], [251, 146, 60], (t - 0.8) / 0.2);
        }
        const lift = 1 + hNorm * 0.16;
        colorMap.set(b.feature.id, [
          Math.min(255, Math.round(rgb[0] * lift)),
          Math.min(255, Math.round(rgb[1] * lift)),
          Math.min(255, Math.round(rgb[2] * lift)),
          245,
        ]);
        continue;
      }

      const [r, g, bl] = lerpRgb([13, 19, 31], [30, 41, 59], hNorm);
      colorMap.set(b.feature.id, [r, g, bl, 240]);
    }

    return colorMap;
  }, [vizMode, indexedBuildings, filteredCrimes, walkScore]);

  const kdeLayer = useMemo(() => {
    if (vizMode !== "kde") return null;
    return new HeatmapLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-kde-heatmap",
      ...UNDER_ROADS,
      data: filteredCrimes,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getWeight: (f) => f.properties.risk_points,
      colorRange: KDE_COLOR_RANGE,
      radiusPixels: 54,
      intensity: 1.75,
      threshold: 0.03,
      opacity: 0.94,
    });
  }, [vizMode, filteredCrimes]);

  const hexLayer = useMemo(() => {
    if (vizMode !== "hexbin") return null;
    return new HexagonLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-crime-hex",
      data: filteredCrimes,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getElevationWeight: (f) => f.properties.risk_points,
      getColorWeight: (f) => f.properties.risk_points,
      colorRange: HEX_COLOR_RANGE,
      radius: controls.hexRadius,
      elevationRange: [18, 240],
      elevationScale: controls.extrusionScale,
      lowerPercentile: 15,
      extruded: true,
      coverage: 0.82,
      opacity: 0.88,
      material: BUILDING_MATERIAL,
      pickable: true,
      onHover: (info) => {
        if (info.object) {
          const obj = info.object as {
            count?: number;
            points?: unknown[];
            elevationValue?: number;
          };
          const count = obj.count ?? obj.points?.length ?? 0;
          const score = obj.elevationValue !== undefined ? obj.elevationValue.toFixed(1) : "—";
          hoverCbRef.current(
            `HEXBIN (${controls.hexRadius}m) · ${count} incidents · risk index ${score}`,
          );
          return true;
        }
        hoverCbRef.current(null);
        return false;
      },
    });
  }, [vizMode, filteredCrimes, controls.hexRadius, controls.extrusionScale]);

  const precinctChoroplethGeoJson = useMemo(() => {
    if (vizMode !== "choropleth") return null;

    const counts = new Map<string, { incidents: number; felonies: number }>();
    for (const f of filteredCrimes) {
      const pct = String(f.properties.precinct);
      const prev = counts.get(pct) ?? { incidents: 0, felonies: 0 };
      prev.incidents += 1;
      if (f.properties.category === "felony") prev.felonies += 1;
      counts.set(pct, prev);
    }

    const stats = precinctZones.map((z) => {
      const c = counts.get(z.precinct) ?? { incidents: 0, felonies: 0 };
      const ratePer10k = (c.incidents / z.population) * 10_000;
      return { z, incidents: c.incidents, felonies: c.felonies, ratePer10k };
    });

    const maxRate = Math.max(1, ...stats.map((s) => s.ratePer10k));

    return {
      type: "FeatureCollection" as const,
      features: stats.map(({ z, incidents, felonies, ratePer10k }) => ({
        type: "Feature" as const,
        id: `pct-${z.precinct}`,
        geometry: z.geometry,
        properties: {
          precinct: z.precinct,
          name: z.name,
          population: z.population,
          incidents,
          felonies,
          ratePer10k,
          norm: ratePer10k / maxRate,
        },
      })),
    };
  }, [vizMode, precinctZones, filteredCrimes]);

  const choroplethLayer = useMemo(() => {
    if (vizMode !== "choropleth" || !precinctChoroplethGeoJson) return null;
    return new GeoJsonLayer<PrecinctChoroplethProps>({
      id: "sentinel-precinct-choropleth",
      ...UNDER_ROADS,
      data: precinctChoroplethGeoJson as unknown as GeoJSON.FeatureCollection<
        GeoJSON.Geometry,
        PrecinctChoroplethProps
      >,
      filled: true,
      stroked: true,
      pickable: true,
      autoHighlight: true,
      highlightColor: [255, 255, 255, 55],
      getFillColor: (f) => choroplethColor(f.properties.norm),
      getLineColor: [226, 232, 240, 210],
      lineWidthMinPixels: 1.8,
      onHover: (info) => {
        const feat = info.object as { properties?: PrecinctChoroplethProps } | undefined;
        if (feat?.properties) {
          const p = feat.properties;
          hoverCbRef.current(
            `PCT ${p.precinct} · ${p.name} · ${p.ratePer10k.toFixed(1)} per 10k residents · ${p.incidents} incidents (${p.felonies} felonies)`,
          );
        } else {
          hoverCbRef.current(null);
        }
      },
    });
  }, [vizMode, precinctChoroplethGeoJson]);

  const riskBuildingsLayer = useMemo(() => {
    if (vizMode !== "buildings" || buildings.length === 0) return null;
    return new GeoJsonLayer<BuildingProperties>({
      id: "sentinel-risk-buildings",
      data: {
        type: "FeatureCollection",
        features: buildings,
      } as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, BuildingProperties>,
      extruded: true,
      wireframe: false,
      material: BUILDING_MATERIAL,
      getElevation: (f) => ((f.properties?.height ?? 14) + 0.8) * controls.extrusionScale,
      getFillColor: (f) =>
        buildingColorMap.get(String(f.id)) ?? ([16, 23, 37, 240] as [number, number, number, number]),
      updateTriggers: {
        getElevation: [controls.extrusionScale],
        getFillColor: [buildingColorMap],
      },
    });
  }, [vizMode, buildings, controls.extrusionScale, buildingColorMap]);

  const buildingsUnderglowLayer = useMemo(() => {
    if (vizMode !== "buildings") return null;
    return new HeatmapLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-buildings-underglow",
      ...UNDER_BUILDINGS,
      data: filteredCrimes,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getWeight: (f) => f.properties.risk_points,
      colorRange: KDE_COLOR_RANGE,
      radiusPixels: 68,
      intensity: 0.85,
      threshold: 0.08,
      opacity: 0.4,
    });
  }, [vizMode, filteredCrimes]);

  const streetPulsesLayer = useMemo(() => {
    if (vizMode !== "buildings" && vizMode !== "kde") return null;
    const isKde = vizMode === "kde";
    return new ScatterplotLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-street-pulses",
      ...(isKde ? UNDER_LABELS : UNDER_BUILDINGS),
      data: filteredCrimes,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getRadius: (f) => (isKde ? 5 : f.properties.category === "felony" ? 11 : 7.5),
      radiusMinPixels: isKde ? 1.8 : 2.5,
      radiusMaxPixels: isKde ? 4.0 : 6.5,
      getFillColor: (f) => hexToRgba(f.properties.color, isKde ? 110 : 185),
      stroked: !isKde,
      getLineColor: (f) => hexToRgba(f.properties.color, 235),
      lineWidthMinPixels: 1,
      pickable: true,
      onClick: (info) => {
        const feat = info.object as GeoJSONFeature<CrimeProperties> | undefined;
        if (feat) {
          crimeClickedFlagRef.current = true;
          selectCrimeRef.current(feat);
          return true;
        }
        return false;
      },
      onHover: (info) => {
        const feat = info.object as GeoJSONFeature<CrimeProperties> | undefined;
        if (feat?.properties) {
          const p = feat.properties;
          hoverCbRef.current(
            `${p.offense} (${p.category.toUpperCase()}) · ${p.date} ${p.time} · PCT ${p.precinct} · Click to inspect`,
          );
        } else {
          hoverCbRef.current(null);
        }
      },
    });
  }, [vizMode, filteredCrimes]);

  const felonyNeedles = useMemo(
    () => (vizMode === "buildings" ? filteredCrimes.filter((f) => f.properties.category === "felony") : []),
    [vizMode, filteredCrimes],
  );

  const felonyNeedlesLayer = useMemo(() => {
    if (vizMode !== "buildings" || felonyNeedles.length === 0) return null;
    return new ColumnLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-felony-needles",
      data: felonyNeedles,
      diskResolution: 6,
      radius: 1.5,
      extruded: true,
      elevationScale: controls.extrusionScale,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getElevation: (f) => 30 + (f.properties.weight ?? 0.5) * 26,
      getFillColor: [248, 113, 113, 185],
      pickable: true,
      onClick: (info) => {
        const feat = info.object as GeoJSONFeature<CrimeProperties> | undefined;
        if (feat) {
          crimeClickedFlagRef.current = true;
          selectCrimeRef.current(feat);
          return true;
        }
        return false;
      },
      onHover: (info) => {
        const feat = info.object as GeoJSONFeature<CrimeProperties> | undefined;
        if (feat?.properties) {
          const p = feat.properties;
          hoverCbRef.current(
            `${p.offense} (FELONY) · ${p.date} ${p.time} · PCT ${p.precinct} · Click to inspect`,
          );
        } else {
          hoverCbRef.current(null);
        }
      },
    });
  }, [vizMode, felonyNeedles, controls.extrusionScale]);

  const selectedLayer = useMemo(() => {
    if (!selectedCrime) return null;
    if (!is3DMode) {
      return new ScatterplotLayer<GeoJSONFeature<CrimeProperties>>({
        id: "sentinel-selected-crime",
        ...UNDER_LABELS,
        data: [selectedCrime],
        getPosition: (f) => f.geometry.coordinates as [number, number],
        getRadius: 24,
        radiusMinPixels: 10,
        radiusMaxPixels: 16,
        filled: false,
        stroked: true,
        getLineColor: [248, 250, 252, 255],
        lineWidthMinPixels: 2.5,
      });
    }
    return new ColumnLayer<GeoJSONFeature<CrimeProperties>>({
      id: "sentinel-selected-crime",
      data: [selectedCrime],
      diskResolution: 12,
      radius: 2.5,
      extruded: true,
      elevationScale: controls.extrusionScale,
      getPosition: (f) => f.geometry.coordinates as [number, number],
      getElevation: () => 96,
      getFillColor: [248, 250, 252, 245],
    });
  }, [selectedCrime, is3DMode, controls.extrusionScale]);

  const walkBufferLayer = useMemo(() => {
    if (!walkScore) return null;
    const palette = gradeToRgba(walkScore.risk_grade);
    return new GeoJsonLayer({
      id: "sentinel-walk-zone",
      ...(is3DMode ? UNDER_BUILDINGS : UNDER_LABELS),
      data: {
        type: "FeatureCollection",
        features: [walkScore.buffer_geojson],
      } as unknown as GeoJSON.FeatureCollection,
      filled: true,
      stroked: true,
      getFillColor: palette.fill,
      getLineColor: palette.stroke,
      lineWidthMinPixels: 2.8,
    });
  }, [walkScore, is3DMode]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    const activeLayers: Layer[] = [];
    if (kdeLayer) activeLayers.push(kdeLayer);
    if (choroplethLayer) activeLayers.push(choroplethLayer);
    if (buildingsUnderglowLayer) activeLayers.push(buildingsUnderglowLayer);
    if (walkBufferLayer) activeLayers.push(walkBufferLayer);
    if (streetPulsesLayer) activeLayers.push(streetPulsesLayer);
    if (riskBuildingsLayer) activeLayers.push(riskBuildingsLayer);
    if (felonyNeedlesLayer) activeLayers.push(felonyNeedlesLayer);
    if (selectedLayer) activeLayers.push(selectedLayer);
    if (hexLayer) activeLayers.push(hexLayer);

    overlay.setProps({ layers: activeLayers });
  }, [
    kdeLayer,
    choroplethLayer,
    buildingsUnderglowLayer,
    walkBufferLayer,
    streetPulsesLayer,
    riskBuildingsLayer,
    felonyNeedlesLayer,
    selectedLayer,
    hexLayer,
  ]);

  return <div ref={containerRef} className="engine-container" />;
}
