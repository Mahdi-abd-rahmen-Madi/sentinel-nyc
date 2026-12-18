import { X } from "lucide-react";
import type { CrimeProperties, GeoJSONFeature } from "../types/gis";

interface IncidentInspectorProps {
  crime: GeoJSONFeature<CrimeProperties>;
  onClose: () => void;
  onAnalyzeAround: (lon: number, lat: number) => void;
}

export function IncidentInspector({
  crime,
  onClose,
  onAnalyzeAround,
}: IncidentInspectorProps) {
  const p = crime.properties;
  const [lon, lat] = crime.geometry.coordinates as [number, number];

  return (
    <aside className="inspector-card" aria-label="NYPD Incident Inspector">
      <div className="section-label">
        <span style={{ color: p.color }}>● {p.category.toUpperCase()} INCIDENT</span>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            color: "#94a3b8",
            cursor: "pointer",
            padding: 2,
          }}
          aria-label="Close Inspector"
        >
          <X size={14} />
        </button>
      </div>

      <div>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#f8fafc" }}>{p.offense}</div>
        <div style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 2 }}>{p.sub_offense}</div>
      </div>

      <div className="inspector-grid">
        <div className="inspector-cell">
          <span>DATE / TIME</span>
          <strong>
            {p.date} · {p.time}
          </strong>
        </div>
        <div className="inspector-cell">
          <span>PRECINCT</span>
          <strong>
            NYPD PCT {p.precinct}
          </strong>
        </div>
        <div className="inspector-cell">
          <span>PREMISE</span>
          <strong>{p.premise}</strong>
        </div>
        <div className="inspector-cell">
          <span>LOCATION</span>
          <strong>{p.location_type}</strong>
        </div>
      </div>

      <div className="mono-muted">
        WGS84: {lat.toFixed(5)}°N, {Math.abs(lon).toFixed(5)}°W · Risk Weight {p.risk_points}
      </div>

      <button
        type="button"
        className="action-btn emerald"
        onClick={() => onAnalyzeAround(lon, lat)}
      >
        SCORE WALK RADIUS HERE
      </button>
    </aside>
  );
}
