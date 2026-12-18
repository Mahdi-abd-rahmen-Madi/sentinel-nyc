import type {
  BuildingProperties,
  CrimeProperties,
  GeoJSONFeature,
  GeoJSONFeatureCollection,
  OffenseStat,
  SafetyBundle,
  SafetyFilters,
  SafetyOverview,
  WalkScoreResponse,
} from "../types/gis";

let cachedCrimes: GeoJSONFeature<CrimeProperties>[] = [];

function staticAssetUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || "./";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${relPath.replace(/^\/+/, "")}`;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load ${url} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

function scoreToGrade(score: number): {
  grade: WalkScoreResponse["risk_grade"];
  label: string;
} {
  if (score >= 80) return { grade: "A", label: "Low Incident Density" };
  if (score >= 65) return { grade: "B", label: "Moderate Urban Activity" };
  if (score >= 48) return { grade: "C", label: "Elevated Street Caution" };
  if (score >= 32) return { grade: "D", label: "High Incident Cluster" };
  return { grade: "F", label: "Critical Hotspot Zone" };
}

function buildBufferPolygon(lon: number, lat: number, radiusM: number, segments = 64): number[][][] {
  const metersPerDegLat = 111_320.0;
  const metersPerDegLon = Math.max(1.0, 111_320.0 * Math.cos((lat * Math.PI) / 180));
  const dLon = radiusM / metersPerDegLon;
  const dLat = radiusM / metersPerDegLat;
  const ring: number[][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    ring.push([lon + Math.cos(theta) * dLon, lat + Math.sin(theta) * dLat]);
  }
  return [ring];
}

export async function loadSafetyBundle(): Promise<SafetyBundle> {
  const [overview, crimes, buildings] = await Promise.all([
    fetchJson<SafetyOverview>(staticAssetUrl("data/overview.json")),
    fetchJson<GeoJSONFeatureCollection<CrimeProperties>>(staticAssetUrl("data/crimes.json")),
    fetchJson<GeoJSONFeatureCollection<BuildingProperties>>(staticAssetUrl("data/buildings.json")),
  ]);

  cachedCrimes = crimes.features;
  return { overview, buildings, crimes };
}

export async function analyzeWalkSafety(
  lon: number,
  lat: number,
  walkMinutes: number,
  filters: SafetyFilters,
): Promise<WalkScoreResponse> {
  const effectiveRadius = walkMinutes * 80.0;
  const metersPerDegLat = 111_320.0;
  const metersPerDegLon = Math.max(1.0, 111_320.0 * Math.cos((lat * Math.PI) / 180));
  const radiusSq = effectiveRadius * effectiveRadius;

  const sevCounts = { felony: 0, misdemeanor: 0, violation: 0 };
  const offenseCounts = new Map<string, number>();
  const premiseCounts = new Map<string, number>();
  const precinctCounts = new Map<string, number>();

  let totalIncidents = 0;
  let dayIncidents = 0;
  let nightIncidents = 0;
  let weightedRisk = 0;
  let dayWeightedRisk = 0;
  let nightWeightedRisk = 0;

  for (const feat of cachedCrimes) {
    const p = feat.properties;
    if (filters.severity !== "all" && p.category !== filters.severity) continue;
    if (filters.offense !== "all" && p.offense.toLowerCase() !== filters.offense.toLowerCase()) {
      continue;
    }
    if (p.hour < filters.hourMin || p.hour > filters.hourMax) continue;

    const coords = feat.geometry.coordinates as [number, number];
    const dx = (coords[0] - lon) * metersPerDegLon;
    const dy = (coords[1] - lat) * metersPerDegLat;
    if (dx * dx + dy * dy > radiusSq) continue;

    totalIncidents += 1;
    sevCounts[p.category] += 1;
    offenseCounts.set(p.offense, (offenseCounts.get(p.offense) ?? 0) + 1);
    premiseCounts.set(p.premise, (premiseCounts.get(p.premise) ?? 0) + 1);
    precinctCounts.set(p.precinct, (precinctCounts.get(p.precinct) ?? 0) + 1);
    const pts = p.risk_points ?? 1.5;
    if (p.is_night) {
      nightIncidents += 1;
      nightWeightedRisk += pts;
    } else {
      dayIncidents += 1;
      dayWeightedRisk += pts;
    }
    weightedRisk += pts;
  }

  const areaSqM = Math.round(Math.PI * effectiveRadius * effectiveRadius * 10) / 10;
  const areaHa = maxOne(areaSqM / 10_000.0);
  const riskPerHa = weightedRisk / areaHa;

  const safetyScore = clampScore(Math.round(100.0 * Math.exp(-riskPerHa / 5.5)));
  const { grade, label } = scoreToGrade(safetyScore);

  const dayRiskPerHa = (dayWeightedRisk * (24.0 / 14.0)) / areaHa;
  const nightRiskPerHa = (nightWeightedRisk * (24.0 / 10.0)) / areaHa;
  const daySafetyScore = clampScore(Math.round(100.0 * Math.exp(-dayRiskPerHa / 5.5)));
  const nightSafetyScore = clampScore(Math.round(100.0 * Math.exp(-nightRiskPerHa / 5.5)));

  const toTopStats = (map: Map<string, number>, limit: number): OffenseStat[] =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count }));

  const topPrecinct = Array.from(precinctCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    center: [lon, lat],
    walk_minutes: walkMinutes,
    radius_m: effectiveRadius,
    area_sq_m: areaSqM,
    safety_score: safetyScore,
    risk_grade: grade,
    risk_label: label,
    total_incidents: totalIncidents,
    severity_breakdown: sevCounts,
    day_incidents: dayIncidents,
    night_incidents: nightIncidents,
    day_safety_score: daySafetyScore,
    day_risk_grade: scoreToGrade(daySafetyScore).grade,
    night_safety_score: nightSafetyScore,
    night_risk_grade: scoreToGrade(nightSafetyScore).grade,
    top_offenses: toTopStats(offenseCounts, 6),
    top_premises: toTopStats(premiseCounts, 4),
    nearest_precinct: topPrecinct ?? "14",
    intersecting_buildings: Math.max(18, Math.round(areaHa * 7.5)),
    buffer_geojson: {
      type: "Feature",
      id: `walk-buffer-${lon.toFixed(5)}-${lat.toFixed(5)}-${Math.round(effectiveRadius)}`,
      geometry: {
        type: "Polygon",
        coordinates: buildBufferPolygon(lon, lat, effectiveRadius),
      },
      properties: {
        center: [lon, lat],
        radius_m: effectiveRadius,
        walk_minutes: walkMinutes,
        safety_score: safetyScore,
        risk_grade: grade,
      },
    },
  };
}

function clampScore(v: number): number {
  return Math.max(5, Math.min(98, v));
}

function maxOne(v: number): number {
  return Math.max(1.0, v);
}
