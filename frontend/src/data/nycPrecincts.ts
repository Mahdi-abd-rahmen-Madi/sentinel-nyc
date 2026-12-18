export interface PrecinctMeta {
  precinct: string;
  name: string;
  population: number;
}

export interface PrecinctZone extends PrecinctMeta {
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}

export const MANHATTAN_PRECINCT_META: Record<string, PrecinctMeta> = {
  "1": { precinct: "1", name: "Lower Manhattan / FiDi & Tribeca", population: 66_500 },
  "5": { precinct: "5", name: "Chinatown / SoHo / Little Italy", population: 52_000 },
  "6": { precinct: "6", name: "Greenwich Village / West Village", population: 61_500 },
  "7": { precinct: "7", name: "Lower East Side", population: 58_000 },
  "9": { precinct: "9", name: "East Village / Alphabet City", population: 76_000 },
  "10": { precinct: "10", name: "Chelsea / Hudson Yards", population: 50_500 },
  "13": { precinct: "13", name: "Flatiron / Gramercy / Union Sq", population: 92_000 },
  "14": { precinct: "14", name: "Midtown South / Times Sq & Penn", population: 28_500 },
  "17": { precinct: "17", name: "Midtown East / Murray Hill", population: 79_000 },
  "18": { precinct: "18", name: "Midtown North / Hell's Kitchen", population: 56_000 },
  "19": { precinct: "19", name: "Upper East Side", population: 208_000 },
  "20": { precinct: "20", name: "Upper West Side", population: 102_000 },
};

const FALLBACK_COORDS: Record<string, number[][][]> = {
  "1": [
    [
      [-74.0185, 40.7005],
      [-74.0005, 40.7035],
      [-73.9985, 40.7135],
      [-74.0055, 40.7245],
      [-74.0125, 40.7255],
      [-74.0185, 40.7145],
      [-74.0185, 40.7005],
    ],
  ],
  "5": [
    [
      [-74.0055, 40.7245],
      [-73.9985, 40.7135],
      [-73.9905, 40.7135],
      [-73.9895, 40.7235],
      [-73.9965, 40.7265],
      [-74.0055, 40.7245],
    ],
  ],
  "7": [
    [
      [-73.9905, 40.7135],
      [-73.9755, 40.7115],
      [-73.9725, 40.7215],
      [-73.9895, 40.7235],
      [-73.9905, 40.7135],
    ],
  ],
  "6": [
    [
      [-74.0125, 40.7255],
      [-73.9965, 40.7265],
      [-73.9915, 40.7355],
      [-74.0095, 40.7425],
      [-74.0125, 40.7255],
    ],
  ],
  "9": [
    [
      [-73.9965, 40.7265],
      [-73.9895, 40.7235],
      [-73.9725, 40.7215],
      [-73.9715, 40.7315],
      [-73.9915, 40.7355],
      [-73.9965, 40.7265],
    ],
  ],
  "10": [
    [
      [-74.0095, 40.7425],
      [-73.9915, 40.7355],
      [-73.9885, 40.7525],
      [-74.0045, 40.7615],
      [-74.0095, 40.7425],
    ],
  ],
  "13": [
    [
      [-73.9915, 40.7355],
      [-73.9715, 40.7315],
      [-73.9685, 40.7445],
      [-73.9845, 40.7495],
      [-73.9885, 40.7525],
      [-73.9915, 40.7355],
    ],
  ],
  "14": [
    [
      [-73.9975, 40.7555],
      [-73.9885, 40.7525],
      [-73.9845, 40.7495],
      [-73.9775, 40.7525],
      [-73.9825, 40.7615],
      [-73.9945, 40.7635],
      [-73.9975, 40.7555],
    ],
  ],
  "17": [
    [
      [-73.9845, 40.7495],
      [-73.9685, 40.7445],
      [-73.9605, 40.7585],
      [-73.9735, 40.7645],
      [-73.9775, 40.7525],
      [-73.9845, 40.7495],
    ],
  ],
  "18": [
    [
      [-74.0015, 40.7625],
      [-73.9945, 40.7635],
      [-73.9825, 40.7615],
      [-73.9735, 40.7645],
      [-73.9785, 40.7745],
      [-73.9965, 40.7755],
      [-74.0015, 40.7625],
    ],
  ],
};

export const FALLBACK_MANHATTAN_PRECINCTS: PrecinctZone[] = Object.entries(FALLBACK_COORDS).map(
  ([pct, coordinates]) => ({
    ...MANHATTAN_PRECINCT_META[pct],
    geometry: { type: "Polygon", coordinates },
  }),
);

const NYC_OPEN_DATA_PRECINCTS_URL =
  "https://data.cityofnewyork.us/resource/y76i-bdw7.geojson?$limit=100";

let cachedZones: PrecinctZone[] | null = null;

/**
 * Fetches official NYC Open Data NYPD Police Precinct boundaries (accurate Manhattan
 * shoreline & precinct dividers) and falls back gracefully to embedded polygons offline.
 */
export async function loadManhattanPrecincts(): Promise<PrecinctZone[]> {
  if (cachedZones) return cachedZones;

  try {
    const res = await fetch(NYC_OPEN_DATA_PRECINCTS_URL);
    if (!res.ok) throw new Error(`NYC Open Data returned ${res.status}`);
    const fc = (await res.json()) as GeoJSON.FeatureCollection;
    const zones: PrecinctZone[] = [];

    for (const feat of fc.features ?? []) {
      const rawPct = String((feat.properties as Record<string, unknown>)?.precinct ?? "").trim();
      const meta = MANHATTAN_PRECINCT_META[rawPct];
      if (!meta || !feat.geometry) continue;
      if (feat.geometry.type !== "Polygon" && feat.geometry.type !== "MultiPolygon") continue;
      zones.push({
        ...meta,
        geometry: feat.geometry,
      });
    }

    if (zones.length >= 6) {
      cachedZones = zones;
      return zones;
    }
  } catch {
    // Offline or blocked — fall back to embedded Manhattan precinct geometry
  }

  cachedZones = FALLBACK_MANHATTAN_PRECINCTS;
  return cachedZones;
}
