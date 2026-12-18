import { Compass, Filter, Moon, ShieldAlert, SlidersHorizontal, Sun } from "lucide-react";
import type {
  CameraPreset,
  OffenseStat,
  SafetyFilters,
  SeverityFilter,
  StyleControls,
  VizMode,
  WalkScoreResponse,
} from "../types/gis";

interface SidebarProps {
  isOpen: boolean;
  vizMode: VizMode;
  filters: SafetyFilters;
  onChangeSeverity: (sev: SeverityFilter) => void;
  onChangeOffense: (offense: string) => void;
  topOffenses: OffenseStat[];
  presets: CameraPreset[];
  activePreset: CameraPreset;
  onSelectPreset: (preset: CameraPreset) => void;
  controls: StyleControls;
  onChangeControl: <K extends keyof StyleControls>(key: K, value: StyleControls[K]) => void;
  walkScore: WalkScoreResponse | null;
  walkLoading: boolean;
  onScanCenter: () => void;
  onClearWalkScore: () => void;
  onChangeWalkMinutes: (minutes: number) => void;
}

const SEVERITIES: Array<{ id: SeverityFilter; label: string }> = [
  { id: "all", label: "ALL" },
  { id: "felony", label: "FEL" },
  { id: "misdemeanor", label: "MIS" },
  { id: "violation", label: "VIO" },
];

const WALK_OPTIONS = [
  { minutes: 3, label: "3m · 240m" },
  { minutes: 5, label: "5m · 400m" },
  { minutes: 10, label: "10m · 800m" },
];

function gradeStrokeColor(grade?: WalkScoreResponse["risk_grade"]): string {
  if (grade === "A" || grade === "B") return "#34d399";
  if (grade === "C") return "#fbbf24";
  return "#f87171";
}

export function Sidebar({
  isOpen,
  vizMode,
  filters,
  onChangeSeverity,
  onChangeOffense,
  topOffenses,
  presets,
  activePreset,
  onSelectPreset,
  controls,
  onChangeControl,
  walkScore,
  walkLoading,
  onScanCenter,
  onClearWalkScore,
  onChangeWalkMinutes,
}: SidebarProps) {
  const totalInRadius = walkScore?.total_incidents ?? 0;
  const felPct = totalInRadius
    ? ((walkScore?.severity_breakdown.felony ?? 0) / totalInRadius) * 100
    : 0;
  const misPct = totalInRadius
    ? ((walkScore?.severity_breakdown.misdemeanor ?? 0) / totalInRadius) * 100
    : 0;
  const vioPct = totalInRadius
    ? ((walkScore?.severity_breakdown.violation ?? 0) / totalInRadius) * 100
    : 0;

  const ringRadius = 23;
  const ringCirc = 2 * Math.PI * ringRadius;
  const scorePct = walkScore ? Math.max(0, Math.min(100, walkScore.safety_score)) / 100 : 0;
  const ringOffset = ringCirc * (1 - scorePct);
  const ringColor = walkScore ? gradeStrokeColor(walkScore.risk_grade) : "#64748b";
  const is3DMode = vizMode === "hexbin" || vizMode === "buildings";

  return (
    <aside className={`sidebar ${isOpen ? "" : "collapsed"}`} aria-label="Sentinel NYC Inspector">
      {/* Compact Incident Filters */}
      <section className="rail-section">
        <div className="section-label">
          <span>Incident Filters</span>
          <Filter size={12} />
        </div>
        <div className="seg-group" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
          {SEVERITIES.map((sev) => (
            <button
              key={sev.id}
              type="button"
              className={`seg-btn ${sev.id} ${filters.severity === sev.id ? "active" : ""}`}
              onClick={() => onChangeSeverity(sev.id)}
            >
              {sev.label}
            </button>
          ))}
        </div>
        <select
          className="offense-select"
          style={{ width: "100%", maxWidth: "none" }}
          aria-label="Filter by Offense Type"
          value={filters.offense}
          onChange={(e) => onChangeOffense(e.target.value)}
        >
          <option value="all">All Offenses ({topOffenses.length}+)</option>
          {topOffenses.map((o) => (
            <option key={o.name} value={o.name}>
              {o.name} ({o.count})
            </option>
          ))}
        </select>
      </section>

      {/* Walk-Radius Safety Score Analyzer with Day vs. Night Split */}
      <section className="rail-section">
        <div className="section-label">
          <span>Walk-Radius Safety Score</span>
          <ShieldAlert size={12} color="#10b981" />
        </div>

        <div className="walk-btn-row">
          {WALK_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              className={`walk-chip ${controls.walkMinutes === opt.minutes ? "active" : ""}`}
              onClick={() => onChangeWalkMinutes(opt.minutes)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className="action-btn emerald"
            style={{ flex: 1 }}
            onClick={onScanCenter}
            disabled={walkLoading}
          >
            {walkLoading ? "SCORING ZONE..." : "ANALYZE SECTOR CENTER"}
          </button>
          {walkScore && (
            <button type="button" className="action-btn" onClick={onClearWalkScore}>
              CLR
            </button>
          )}
        </div>

        {walkScore ? (
          <div className="safety-card">
            <div className="safety-header">
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#f8fafc" }}>
                  {walkScore.risk_label}
                </div>
                <div className="mono-muted" style={{ marginTop: 3 }}>
                  PCT {walkScore.nearest_precinct} · {walkScore.total_incidents} reports
                </div>
                <div className="mono-muted" style={{ marginTop: 2 }}>
                  {walkScore.walk_minutes}m walk ({Math.round(walkScore.radius_m)}m radius)
                </div>
              </div>

              <div className="score-ring-wrap" aria-label={`Safety grade ${walkScore.risk_grade}`}>
                <svg className="score-ring-svg" width="56" height="56" viewBox="0 0 56 56">
                  <circle
                    cx="28"
                    cy="28"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.18)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={ringRadius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    style={{ transition: "stroke-dashoffset 0.35s ease, stroke 0.2s ease" }}
                  />
                </svg>
                <div className="score-ring-center">
                  <span className="score-ring-grade" style={{ color: ringColor }}>
                    {walkScore.risk_grade}
                  </span>
                  <span className="score-ring-val">{walkScore.safety_score}/100</span>
                </div>
              </div>
            </div>

            {/* Day vs. Night Normalized Safety Score Split */}
            {walkScore.day_safety_score !== undefined &&
              walkScore.night_safety_score !== undefined && (
                <div className="day-night-split">
                  <div className="dn-chip">
                    <div className="dn-label">
                      <Sun size={11} color="#fbbf24" />
                      <span>DAY</span>
                    </div>
                    <strong style={{ color: gradeStrokeColor(walkScore.day_risk_grade) }}>
                      {walkScore.day_risk_grade} · {walkScore.day_safety_score}
                    </strong>
                    <span className="mono-muted">{walkScore.day_incidents} reports</span>
                  </div>
                  <div className="dn-chip">
                    <div className="dn-label">
                      <Moon size={11} color="#818cf8" />
                      <span>NIGHT</span>
                    </div>
                    <strong style={{ color: gradeStrokeColor(walkScore.night_risk_grade) }}>
                      {walkScore.night_risk_grade} · {walkScore.night_safety_score}
                    </strong>
                    <span className="mono-muted">{walkScore.night_incidents} reports</span>
                  </div>
                </div>
              )}

            <div>
              <div className="split-bar">
                <div style={{ width: `${felPct}%`, background: "#ef4444" }} />
                <div style={{ width: `${misPct}%`, background: "#f97316" }} />
                <div style={{ width: `${vioPct}%`, background: "#eab308" }} />
              </div>
              <div
                className="mono-muted"
                style={{ display: "flex", justifyContent: "space-between", marginTop: 5 }}
              >
                <span style={{ color: "#f87171" }}>FEL {walkScore.severity_breakdown.felony}</span>
                <span style={{ color: "#fb923c" }}>
                  MIS {walkScore.severity_breakdown.misdemeanor}
                </span>
                <span style={{ color: "#facc15" }}>
                  VIO {walkScore.severity_breakdown.violation}
                </span>
              </div>
            </div>

            {walkScore.top_offenses.length > 0 && (
              <div
                className="offense-list"
                style={{ borderTop: "1px solid rgba(148,163,184,0.14)", paddingTop: 6 }}
              >
                <div className="mono-muted" style={{ marginBottom: 2 }}>
                  TOP OFFENSES IN RADIUS
                </div>
                {walkScore.top_offenses.slice(0, 3).map((o) => (
                  <div key={o.name} className="offense-row">
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 210,
                      }}
                    >
                      {o.name}
                    </span>
                    <strong>{o.count}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="safety-empty-hint">
            Click any Manhattan corner to score its walk radius and compare{" "}
            <strong>Day vs. Night</strong> safety.
          </div>
        )}
      </section>

      {/* Compact 2x2 NYC Sectors */}
      <section className="rail-section">
        <div className="section-label">
          <span>NYC Sectors</span>
          <Compass size={12} />
        </div>
        <div className="sector-chip-grid">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`walk-chip ${activePreset.id === preset.id ? "active" : ""}`}
              onClick={() => onSelectPreset(preset)}
              title={`${preset.label} (${preset.neighborhood})`}
            >
              {preset.label.split("/")[0].split("&")[0].trim()}
            </button>
          ))}
        </div>
      </section>

      {/* Contextual 3D Geometry Controls */}
      {is3DMode && (
        <section className="rail-section">
          <div className="section-label">
            <span>3D Geometry</span>
            <SlidersHorizontal size={12} />
          </div>

          <div className="slider-group">
            <div className="slider-header">
              <span>Extrusion Scale</span>
              <strong>{controls.extrusionScale.toFixed(1)}×</strong>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={controls.extrusionScale}
              onChange={(e) => onChangeControl("extrusionScale", Number(e.target.value))}
            />
          </div>

          {vizMode === "hexbin" && (
            <div className="slider-group">
              <div className="slider-header">
                <span>Hexbin Radius</span>
                <strong>{controls.hexRadius}m</strong>
              </div>
              <input
                type="range"
                min={100}
                max={350}
                step={25}
                value={controls.hexRadius}
                onChange={(e) => onChangeControl("hexRadius", Number(e.target.value))}
              />
            </div>
          )}
        </section>
      )}
    </aside>
  );
}
