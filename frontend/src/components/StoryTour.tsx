import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  Compass,
  Flame,
  Hexagon,
  MapPinned,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { SeverityFilter, VizMode } from "../types/gis";

export interface StoryCamera {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface StoryChapter {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  accent: string;
  vizMode: VizMode;
  camera: StoryCamera;
  filters: {
    severity: SeverityFilter;
    offense: string;
    hourMin: number;
    hourMax: number;
  };
  walkPin?: { lon: number; lat: number; minutes: number } | null;
  highlightLabel: string;
  highlightValue: string;
  stack: string[];
}

const AUTO_ADVANCE_MS = 6500;

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "kde-overview",
    eyebrow: "01 · KERNEL DENSITY",
    title: "Mapping Manhattan’s Incident Hotspots at 60 FPS",
    body: "Raw point clouds overwhelm the eye. Sentinel NYC opens with a GPU-accelerated Kernel Density Estimation (KDE) surface draped beneath crisp OSM Dark street arteries so transit and commercial hotspots stand out immediately.",
    accent: "#f97316",
    vizMode: "kde",
    camera: { center: [-73.989, 40.742], zoom: 13.1, pitch: 0, bearing: -12 },
    filters: { severity: "all", offense: "all", hourMin: 0, hourMax: 23 },
    walkPin: null,
    highlightLabel: "Visual Layer",
    highlightValue: "2,500 NYPD records · Interleaved WebGL2 KDE surface",
    stack: ["MapLibre GL 5", "deck.gl 9", "OSM Dark MVT"],
  },
  {
    id: "circadian-shift",
    eyebrow: "02 · AFTER-DARK SHIFT",
    title: "How Manhattan’s Risk Footprint Shifts After 8 PM",
    body: "Retail theft dominates daytime corridors, while nightlife and transit hubs surge after dark. Filtering to 20:00–23:59 recomputes the GPU density surface instantaneously in the browser.",
    accent: "#ef4444",
    vizMode: "kde",
    camera: { center: [-73.988, 40.747], zoom: 13.4, pitch: 0, bearing: -14 },
    filters: { severity: "all", offense: "all", hourMin: 20, hourMax: 23 },
    walkPin: null,
    highlightLabel: "Active Time Window",
    highlightValue: "20:00 — 23:59 Nighttime Filter · Sub-millisecond recompute",
    stack: ["React 19", "24h Histogram", "Zero-Latency Filter"],
  },
  {
    id: "precinct-choropleth",
    eyebrow: "03 · PRECINCT NORMALIZATION",
    title: "Fair Neighborhood Comparison per 10,000 Residents",
    body: "Raw counts penalize high-footfall hubs like Midtown South. Switching to official NYC Open Data NYPD Precinct boundaries normalizes incidents per 10k residents for fair neighborhood comparison.",
    accent: "#eab308",
    vizMode: "choropleth",
    camera: { center: [-73.989, 40.738], zoom: 12.6, pitch: 0, bearing: -8 },
    filters: { severity: "all", offense: "all", hourMin: 0, hourMax: 23 },
    walkPin: null,
    highlightLabel: "Official Boundaries",
    highlightValue: "NYC Open Data NYPD Precincts (y76i-bdw7) · Rate per 10k",
    stack: ["NYC Open Data", "Choropleth", "GeoJSON"],
  },
  {
    id: "hexbin-3d",
    eyebrow: "04 · 3D HEXBIN AGGREGATION",
    title: "Eliminating Irregular District Bias in 3D",
    body: "Precinct borders can obscure hyper-local street clusters. Uniform 180m WebGL2 hexagonal bins aggregate severity-weighted risk into extruded 3D columns with 3-point PBR directional lighting.",
    accent: "#fb923c",
    vizMode: "hexbin",
    camera: { center: [-73.9866, 40.752], zoom: 13.7, pitch: 50, bearing: -24 },
    filters: { severity: "all", offense: "all", hourMin: 0, hourMax: 23 },
    walkPin: null,
    highlightLabel: "Spatial Unit",
    highlightValue: "180m uniform hex cells · Severity-weighted 3D extrusion",
    stack: ["HexagonLayer", "3-Point Lighting", "Shared Depth Buffer"],
  },
  {
    id: "walk-safety-3d",
    eyebrow: "05 · 3D BLOCK RISK & WALK-SAFETY",
    title: "Live Walk-Radius Scoring with Day vs. Night Grades",
    body: "Zooming into Midtown illuminates 3,000 extruded building footprints by proximity risk. Dropping a 5-minute walk pin scores any street corner (0–100, A–F) and compares daytime vs. nighttime safety.",
    accent: "#10b981",
    vizMode: "buildings",
    camera: { center: [-73.9866, 40.7559], zoom: 14.3, pitch: 50, bearing: -24 },
    filters: { severity: "all", offense: "all", hourMin: 0, hourMax: 23 },
    walkPin: { lon: -73.9866, lat: 40.7559, minutes: 5 },
    highlightLabel: "Spatial Engine",
    highlightValue: "400m metric walk radius · Normalized Day vs. Night split",
    stack: ["3D Building Tinting", "Client Spatial Engine", "Radial Gauge"],
  },
  {
    id: "explore-cta",
    eyebrow: "06 · INTERACTIVE EXPLORATION",
    title: "Zero-Server WebGL2 Intelligence — Ready to Explore",
    body: "Everything runs directly in your browser at 60 FPS with zero backend latency. Exit the story anytime to click any Manhattan corner, filter offense categories, sweep the 24-hour clock, or share deep links.",
    accent: "#38bdf8",
    vizMode: "buildings",
    camera: { center: [-73.9855, 40.7535], zoom: 14.1, pitch: 48, bearing: -18 },
    filters: { severity: "all", offense: "all", hourMin: 0, hourMax: 23 },
    walkPin: { lon: -73.9866, lat: 40.7559, minutes: 5 },
    highlightLabel: "Power Controls",
    highlightValue: "Keys 1–4 Switch Modes · Space 24h Sweep · Shareable URLs",
    stack: ["React 19", "TypeScript 5.7", "WebGL2", "GitHub Pages"],
  },
];

function ChapterIcon({ id }: { id: string }) {
  if (id === "kde-overview") return <Flame size={15} />;
  if (id === "circadian-shift") return <Clock size={15} />;
  if (id === "precinct-choropleth") return <MapPinned size={15} />;
  if (id === "hexbin-3d") return <Hexagon size={15} />;
  if (id === "walk-safety-3d") return <Building2 size={15} />;
  return <Sparkles size={15} />;
}

interface StoryTourProps {
  chapterIndex: number;
  onChangeChapter: (index: number) => void;
  onExitStory: () => void;
}

export function StoryTour({ chapterIndex, onChangeChapter, onExitStory }: StoryTourProps) {
  // Auto-plays in a continuous loop on launch; pauses automatically on manual navigation
  const [autoPlay, setAutoPlay] = useState(true);
  const chapter = STORY_CHAPTERS[chapterIndex] ?? STORY_CHAPTERS[0];

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setTimeout(() => {
      onChangeChapter((chapterIndex + 1) % STORY_CHAPTERS.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(id);
  }, [autoPlay, chapterIndex, onChangeChapter]);

  const goPrev = () => {
    setAutoPlay(false);
    onChangeChapter((chapterIndex - 1 + STORY_CHAPTERS.length) % STORY_CHAPTERS.length);
  };

  const goNext = () => {
    setAutoPlay(false);
    onChangeChapter((chapterIndex + 1) % STORY_CHAPTERS.length);
  };

  return (
    <aside className="story-card" aria-label="Sentinel NYC Guided Story">
      {/* Live auto-advance progress bar */}
      <div className="story-progress-track">
        {autoPlay ? (
          <div
            key={`${chapter.id}-auto`}
            className="story-progress-fill story-progress-animated"
            style={{
              background: chapter.accent,
              animationDuration: `${AUTO_ADVANCE_MS}ms`,
            }}
          />
        ) : (
          <div
            className="story-progress-fill"
            style={{
              width: `${((chapterIndex + 1) / STORY_CHAPTERS.length) * 100}%`,
              background: chapter.accent,
            }}
          />
        )}
      </div>

      <div className="story-header">
        <div className="story-eyebrow-wrap">
          <span className="story-icon-badge" style={{ background: chapter.accent }}>
            <ChapterIcon id={chapter.id} />
          </span>
          <span className="story-eyebrow" style={{ color: chapter.accent }}>
            {chapter.eyebrow}
          </span>
        </div>

        <button
          type="button"
          className="story-close-btn"
          onClick={onExitStory}
          aria-label="Exit guided story and explore freely"
          title="Explore Freely (Esc)"
        >
          <X size={14} />
        </button>
      </div>

      <div key={chapter.id} className="story-content-fade">
        <h2 className="story-title">{chapter.title}</h2>
        <p className="story-body">{chapter.body}</p>

        <div className="story-highlight">
          <span>{chapter.highlightLabel}</span>
          <strong>{chapter.highlightValue}</strong>
        </div>

        <div className="story-stack-row">
          {chapter.stack.map((tech) => (
            <span key={tech} className="story-tech-pill">
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Clickable chapter dots */}
      <div className="story-dots" role="tablist" aria-label="Story Chapters">
        {STORY_CHAPTERS.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            role="tab"
            aria-selected={idx === chapterIndex}
            aria-label={`Chapter ${idx + 1}: ${ch.title}`}
            className={`story-dot ${idx === chapterIndex ? "active" : ""}`}
            style={idx === chapterIndex ? { background: chapter.accent } : undefined}
            onClick={() => {
              setAutoPlay(false);
              onChangeChapter(idx);
            }}
          />
        ))}
      </div>

      <div className="story-footer">
        <div className="story-nav-left">
          <button
            type="button"
            className="story-nav-btn"
            onClick={goPrev}
            aria-label="Previous chapter"
            title="Previous (←)"
          >
            <ArrowLeft size={13} />
          </button>

          <button
            type="button"
            className={`story-nav-btn ${autoPlay ? "active" : ""}`}
            onClick={() => setAutoPlay((p) => !p)}
            aria-label={autoPlay ? "Pause auto-loop" : "Resume auto-loop"}
            title={autoPlay ? "Pause auto-loop" : "Resume auto-loop"}
          >
            {autoPlay ? <Pause size={12} /> : <Play size={12} />}
          </button>

          <button
            type="button"
            className="story-nav-btn"
            onClick={goNext}
            aria-label="Next chapter"
            title="Next (→)"
          >
            <ArrowRight size={13} />
          </button>

          <span className="story-step-counter">
            {chapterIndex + 1} / {STORY_CHAPTERS.length}
          </span>
        </div>

        <button
          type="button"
          className="story-next-btn"
          style={{ background: "#10b981" }}
          onClick={onExitStory}
        >
          <Compass size={13} />
          <span>Explore Freely</span>
        </button>
      </div>
    </aside>
  );
}
