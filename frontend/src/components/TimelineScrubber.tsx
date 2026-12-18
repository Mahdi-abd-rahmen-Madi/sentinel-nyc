import { useState } from "react";
import { ChevronDown, ChevronUp, Clock, Pause, Play } from "lucide-react";

interface TimelineScrubberProps {
  hourlyCounts: number[];
  hourMin: number;
  hourMax: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onChangeRange: (minH: number, maxH: number) => void;
}

function fmtHour(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

export function TimelineScrubber({
  hourlyCounts,
  hourMin,
  hourMax,
  isPlaying,
  onTogglePlay,
  onChangeRange,
}: TimelineScrubberProps) {
  const [open, setOpen] = useState(false);
  const maxVal = Math.max(1, ...hourlyCounts);
  const isAllDay = hourMin === 0 && hourMax === 23;

  if (!open) {
    return (
      <div className="timeline-pill" aria-label="24-Hour Time Filter">
        <button
          type="button"
          className="timeline-pill-play"
          onClick={onTogglePlay}
          title="Play/Pause 24h sweep (Space)"
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} />}
        </button>

        <button
          type="button"
          className="timeline-pill-trigger"
          onClick={() => setOpen(true)}
          title="Expand 24-hour crime histogram"
        >
          <Clock size={12} />
          <span>
            {isAllDay
              ? "24H ALL"
              : `${fmtHour(hourMin)} — ${String(hourMax).padStart(2, "0")}:59`}
          </span>
          <ChevronUp size={13} />
        </button>
      </div>
    );
  }

  return (
    <section className="timeline-dock-floating" aria-label="24-Hour Crime Timeline">
      <div className="timeline-top">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="action-btn"
            style={{ padding: "4px 9px" }}
            onClick={onTogglePlay}
          >
            {isPlaying ? <Pause size={11} /> : <Play size={11} />}
            <span>{isPlaying ? "PAUSE" : "SWEEP 24H"}</span>
          </button>
          <span className="section-label" style={{ color: "#e2e8f0" }}>
            {fmtHour(hourMin)} — {String(hourMax).padStart(2, "0")}:59
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div className="seg-group">
            <button
              type="button"
              className={`seg-btn all ${isAllDay ? "active" : ""}`}
              onClick={() => onChangeRange(0, 23)}
            >
              24H
            </button>
            <button
              type="button"
              className={`seg-btn misdemeanor ${hourMin === 8 && hourMax === 19 ? "active" : ""}`}
              onClick={() => onChangeRange(8, 19)}
            >
              DAY
            </button>
            <button
              type="button"
              className={`seg-btn ${hourMin === 20 && hourMax === 23 ? "active" : ""}`}
              onClick={() => onChangeRange(20, 23)}
            >
              NIGHT
            </button>
            <button
              type="button"
              className={`seg-btn ${hourMin === 0 && hourMax === 5 ? "active" : ""}`}
              onClick={() => onChangeRange(0, 5)}
            >
              LATE
            </button>
          </div>

          <button
            type="button"
            className="rail-toggle-btn"
            onClick={() => setOpen(false)}
            aria-label="Collapse timeline"
            title="Minimize timeline"
          >
            <ChevronDown size={14} />
          </button>
        </div>
      </div>

      <div className="histogram-bars">
        {hourlyCounts.map((count, h) => {
          const inRange = h >= hourMin && h <= hourMax;
          const pct = Math.max(14, Math.round((count / maxVal) * 100));
          const isNight = h >= 20 || h < 6;
          return (
            <div
              key={h}
              className="hist-bar"
              title={`${fmtHour(h)} · ${count} NYPD incidents`}
              onClick={() => onChangeRange(h, Math.min(23, h + 3))}
              style={{
                height: `${pct}%`,
                background: inRange
                  ? isNight
                    ? "linear-gradient(180deg, #f87171, #dc2626)"
                    : "linear-gradient(180deg, #fb923c, #ea580c)"
                  : "rgba(100, 116, 139, 0.25)",
              }}
            />
          );
        })}
      </div>

      <div className="timeline-ticks">
        <span>00:00</span>
        <span>04:00</span>
        <span>08:00</span>
        <span>12:00</span>
        <span>16:00</span>
        <span>20:00</span>
        <span>23:59</span>
      </div>
    </section>
  );
}
