export type SeverityFilter = "all" | "felony" | "misdemeanor" | "violation";
export type VizMode = "kde" | "hexbin" | "choropleth" | "buildings";

export interface GeoJSONFeature<P = Record<string, unknown>> {
  type: "Feature";
  id: string;
  geometry: {
    type: "Point" | "Polygon" | "LineString";
    coordinates: unknown;
  };
  properties: P;
}

export interface GeoJSONFeatureCollection<P = Record<string, unknown>> {
  type: "FeatureCollection";
  features: GeoJSONFeature<P>[];
}

export interface BuildingProperties {
  name: string;
  height: number;
  base_height: number;
  category: string;
  color: string;
  floors: number;
  construction_year?: string;
}

export interface CrimeProperties {
  label: string;
  offense: string;
  sub_offense: string;
  category: "felony" | "misdemeanor" | "violation";
  borough: string;
  precinct: string;
  date: string;
  time: string;
  hour: number;
  is_night: boolean;
  premise: string;
  location_type: string;
  weight: number;
  risk_points: number;
  color: string;
}

export interface OffenseStat {
  name: string;
  count: number;
}

export interface PrecinctStat {
  precinct: string;
  incidents: number;
  felonies: number;
  risk_index: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  neighborhood: string;
  lon: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface SafetyOverview {
  crs: string;
  city: string;
  default_center: [number, number];
  counts: {
    buildings: number;
    crimes: number;
  };
  severity_counts: {
    felony: number;
    misdemeanor: number;
    violation: number;
  };
  hourly_distribution: number[];
  top_offenses: OffenseStat[];
  precincts: PrecinctStat[];
  presets: CameraPreset[];
}

export interface WalkScoreResponse {
  center: [number, number];
  walk_minutes: number;
  radius_m: number;
  area_sq_m: number;
  safety_score: number;
  risk_grade: "A" | "B" | "C" | "D" | "F";
  risk_label: string;
  total_incidents: number;
  severity_breakdown: {
    felony: number;
    misdemeanor: number;
    violation: number;
  };
  day_incidents: number;
  night_incidents: number;
  day_safety_score?: number;
  day_risk_grade?: "A" | "B" | "C" | "D" | "F";
  night_safety_score?: number;
  night_risk_grade?: "A" | "B" | "C" | "D" | "F";
  top_offenses: OffenseStat[];
  top_premises: OffenseStat[];
  nearest_precinct: string;
  intersecting_buildings: number;
  buffer_geojson: GeoJSONFeature<{
    center: [number, number];
    radius_m: number;
    walk_minutes: number;
    safety_score: number;
    risk_grade: string;
  }>;
}

export interface LayerVisibility {
  buildings: boolean;
  points: boolean;
  heatmap: boolean;
  hexagons: boolean;
}

export interface StyleControls {
  extrusionScale: number;
  pitch: number;
  bearing: number;
  hexRadius: number;
  walkMinutes: number;
}

export interface SafetyFilters {
  severity: SeverityFilter;
  offense: string;
  hourMin: number;
  hourMax: number;
}

export interface SafetyBundle {
  overview: SafetyOverview;
  buildings: GeoJSONFeatureCollection<BuildingProperties>;
  crimes: GeoJSONFeatureCollection<CrimeProperties>;
}
