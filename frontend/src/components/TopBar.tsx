import {
  BookOpen,
  Building2,
  Flame,
  Hexagon,
  MapPinned,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type { VizMode } from "../types/gis";

interface TopBarProps {
  vizMode: VizMode;
  onChangeVizMode: (mode: VizMode) => void;
  filteredCount: number;
  totalCount: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onStartStory: () => void;
}

const MODE_PILLS: Array<{ id: VizMode; label: string; keyHint: string }> = [
  { id: "kde", label: "KDE", keyHint: "1" },
  { id: "hexbin", label: "3D Hex", keyHint: "2" },
  { id: "choropleth", label: "Precincts", keyHint: "3" },
  { id: "buildings", label: "3D Blocks", keyHint: "4" },
];

function ModeIcon({ id }: { id: VizMode }) {
  if (id === "kde") return <Flame size={12} />;
  if (id === "hexbin") return <Hexagon size={12} />;
  if (id === "choropleth") return <MapPinned size={12} />;
  return <Building2 size={12} />;
}

export function TopBar({
  vizMode,
  onChangeVizMode,
  filteredCount,
  totalCount,
  sidebarOpen,
  onToggleSidebar,
  onStartStory,
}: TopBarProps) {
  return (
    <header className="top-command-bar">
      <div className="brand-lockup">
        <button
          type="button"
          className="rail-toggle-btn"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Collapse inspector" : "Expand inspector"}
          title={sidebarOpen ? "Hide inspector" : "Open inspector"}
        >
          {sidebarOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
        </button>
        <span className="brand-dot" />
        <span className="brand-name">SENTINEL NYC</span>
        <button
          type="button"
          className="story-launch-pill"
          onClick={onStartStory}
          title="Launch 6-chapter guided StoryMap"
        >
          <BookOpen size={12} />
          <span>Story</span>
        </button>
      </div>

      {/* Centered 4-Mode Analytical Switcher */}
      <div className="seg-group mode-switcher-bar" role="group" aria-label="Visualization Mode">
        {MODE_PILLS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`seg-btn mode-pill-btn ${vizMode === m.id ? "active" : ""}`}
            onClick={() => onChangeVizMode(m.id)}
            title={`Switch to ${m.label} (Key ${m.keyHint})`}
          >
            <ModeIcon id={m.id} />
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      <div className="telemetry-strip">
        <div className="telemetry-metric">
          <strong style={{ color: "#f87171" }}>{filteredCount.toLocaleString()}</strong>
          <span>/ {totalCount.toLocaleString()} NYPD</span>
        </div>
      </div>
    </header>
  );
}
