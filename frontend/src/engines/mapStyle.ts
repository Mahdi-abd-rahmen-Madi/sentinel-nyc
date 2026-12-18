import type { StyleSpecification } from "maplibre-gl";

/**
 * Pure OSM Dark vector style (OpenFreeMap MVT) with directional lighting,
 * atmospheric horizon fog, vertical building gradients, and zero third-party
 * raster tile dependencies.
 */
export const SENTINEL_OSM_DARK_STYLE: StyleSpecification = {
  version: 8,
  name: "SENTINEL NYC — OSM Dark",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  light: {
    anchor: "viewport",
    color: "#dbeafe",
    intensity: 0.48,
    position: [1.5, 210, 42],
  },
  sky: {
    "sky-color": "#04070f",
    "sky-horizon-blend": 0.45,
    "horizon-color": "#0c162b",
    "horizon-fog-blend": 0.72,
    "fog-color": "#060a14",
    "fog-ground-blend": 0.55,
  },
  sources: {
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
    },
  },
  layers: [
    {
      id: "osm-dark-bg",
      type: "background",
      paint: { "background-color": "#04070d" },
    },
    {
      id: "osm-dark-water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-color": "#070d19" },
    },
    {
      id: "osm-dark-park",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "fill-color": "#081210" },
    },
    {
      id: "osm-dark-roads-minor",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["minor", "service", "path", "track"]]],
      paint: {
        "line-color": "#131b29",
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.5, 16, 1.8],
      },
    },
    {
      id: "osm-dark-roads-major",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: [
        "in",
        ["get", "class"],
        ["literal", ["motorway", "trunk", "primary", "secondary", "tertiary"]],
      ],
      paint: {
        "line-color": "#1e293b",
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.8, 16, 3.8],
      },
    },
    {
      id: "osm-dark-road-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 13.5,
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": 9.5,
      },
      paint: {
        "text-color": "#475569",
        "text-halo-color": "#04070d",
        "text-halo-width": 1.2,
      },
    },
    {
      id: "nyc-3d-buildings",
      type: "fill-extrusion",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13,
      filter: ["!=", ["get", "hide_3d"], true],
      paint: {
        "fill-extrusion-color": [
          "interpolate",
          ["linear"],
          ["coalesce", ["get", "render_height"], 12],
          0,
          "#090e18",
          45,
          "#111827",
          130,
          "#1b2538",
          280,
          "#26344d",
        ],
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-vertical-gradient": true,
        "fill-extrusion-opacity": 0.94,
      },
    },
  ],
};

export function hexToRgba(hex: string, alpha = 220): [number, number, number, number] {
  const clean = hex.replace("#", "");
  const bigint = Number.parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return [r, g, b, alpha];
}
