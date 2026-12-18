import { useCallback, useEffect, useMemo, useState } from "react";
import { analyzeWalkSafety, loadSafetyBundle } from "./api/gisClient";
import { IncidentInspector } from "./components/IncidentInspector";
import { Sidebar } from "./components/Sidebar";
import { STORY_CHAPTERS, StoryTour } from "./components/StoryTour";
import { TimelineScrubber } from "./components/TimelineScrubber";
import { TopBar } from "./components/TopBar";
import { MapLibreDeckEngine } from "./engines/MapLibreDeckEngine";
import type {
  CameraPreset,
  CrimeProperties,
  GeoJSONFeature,
  SafetyBundle,
  SafetyFilters,
  SeverityFilter,
  StyleControls,
  VizMode,
  WalkScoreResponse,
} from "./types/gis";

const VALID_MODES: VizMode[] = ["kde", "hexbin", "choropleth", "buildings"];
const VALID_SEVERITIES: SeverityFilter[] = ["all", "felony", "misdemeanor", "violation"];

function parseInitialUrlState(): {
  storyActive: boolean;
  vizMode: VizMode;
  filters: SafetyFilters;
} {
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get("mode") as VizMode | null;
  const sevParam = params.get("severity") as SeverityFilter | null;
  const hoursParam = params.get("hours");
  const exploreParam = params.get("explore");

  let hourMin = 0;
  let hourMax = 23;
  if (hoursParam && /^\d{1,2}-\d{1,2}$/.test(hoursParam)) {
    const [a, b] = hoursParam.split("-").map(Number);
    if (a >= 0 && b <= 23 && a <= b) {
      hourMin = a;
      hourMax = b;
    }
  }

  const hasDeepLink = Boolean(exploreParam === "1" || modeParam || sevParam || hoursParam);

  return {
    storyActive: !hasDeepLink,
    vizMode: modeParam && VALID_MODES.includes(modeParam) ? modeParam : "kde",
    filters: {
      severity: sevParam && VALID_SEVERITIES.includes(sevParam) ? sevParam : "all",
      offense: "all",
      hourMin,
      hourMax,
    },
  };
}

const INITIAL_CONTROLS: StyleControls = {
  extrusionScale: 1.0,
  pitch: 50,
  bearing: -24,
  hexRadius: 180,
  walkMinutes: 5,
};

const LEGEND_META: Record<
  VizMode,
  { title: string; low: string; high: string; gradientClass: string }
> = {
  kde: {
    title: "KDE INCIDENT DENSITY",
    low: "LOW",
    high: "PEAK",
    gradientClass: "legend-gradient-kde",
  },
  hexbin: {
    title: "3D HEXBIN INTENSITY",
    low: "SPARSE",
    high: "HOTSPOT",
    gradientClass: "legend-gradient-kde",
  },
  choropleth: {
    title: "RATE / 10K RESIDENTS",
    low: "LOWER",
    high: "HIGHER",
    gradientClass: "legend-gradient-choro",
  },
  buildings: {
    title: "3D BLOCK RISK + PINS",
    low: "BASELINE",
    high: "CLUSTER",
    gradientClass: "legend-gradient-kde",
  },
};

export default function App() {
  const initial = useMemo(() => parseInitialUrlState(), []);

  const [bundle, setBundle] = useState<SafetyBundle | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [storyActive, setStoryActive] = useState(initial.storyActive);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [vizMode, setVizMode] = useState<VizMode>(initial.vizMode);
  const [activePreset, setActivePreset] = useState<CameraPreset | null>(null);
  const [presetVersion, setPresetVersion] = useState(0);
  const [controls, setControls] = useState<StyleControls>(INITIAL_CONTROLS);
  const [filters, setFilters] = useState<SafetyFilters>(initial.filters);
  const [isPlaying, setIsPlaying] = useState(false);
  const [walkScore, setWalkScore] = useState<WalkScoreResponse | null>(null);
  const [walkLoading, setWalkLoading] = useState(false);
  const [selectedCrime, setSelectedCrime] = useState<GeoJSONFeature<CrimeProperties> | null>(null);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSafetyBundle()
      .then((data) => {
        if (cancelled) return;
        setBundle(data);
        const firstPreset = data.overview.presets[0];
        if (firstPreset) {
          setActivePreset(firstPreset);
          setControls((prev) => ({
            ...prev,
            pitch: firstPreset.pitch,
            bearing: firstPreset.bearing,
          }));
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const runWalkAnalysis = useCallback(
    async (lon: number, lat: number, minutesOverride?: number, filtersOverride?: SafetyFilters) => {
      setWalkLoading(true);
      try {
        const res = await analyzeWalkSafety(
          lon,
          lat,
          minutesOverride ?? controls.walkMinutes,
          filtersOverride ?? filters,
        );
        setWalkScore(res);
      } catch (err) {
        console.error("Walk safety analysis failed:", err);
      } finally {
        setWalkLoading(false);
      }
    },
    [controls.walkMinutes, filters],
  );

  // Apply StoryMap chapter choreography (vizMode, filters, optional walk pin)
  const activeStoryChapter = storyActive ? STORY_CHAPTERS[chapterIndex] : null;

  useEffect(() => {
    if (!activeStoryChapter || !bundle) return;
    setIsPlaying(false);
    setSelectedCrime(null);
    setVizMode(activeStoryChapter.vizMode);
    setFilters(activeStoryChapter.filters);

    if (activeStoryChapter.walkPin) {
      const { lon, lat, minutes } = activeStoryChapter.walkPin;
      void runWalkAnalysis(lon, lat, minutes, activeStoryChapter.filters);
    } else {
      setWalkScore(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoryChapter, bundle]);

  // Sync Explorer state to URL query params for shareable deep links
  useEffect(() => {
    if (storyActive) return;
    const params = new URLSearchParams();
    params.set("explore", "1");
    params.set("mode", vizMode);
    if (filters.severity !== "all") params.set("severity", filters.severity);
    if (filters.hourMin !== 0 || filters.hourMax !== 23) {
      params.set("hours", `${filters.hourMin}-${filters.hourMax}`);
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }, [storyActive, vizMode, filters.severity, filters.hourMin, filters.hourMax]);

  // Keyboard shortcuts: ←/→ Story chapters, Esc exit story/inspector, 1-4 Viz modes, Space play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      if (e.key === "Escape") {
        if (selectedCrime) setSelectedCrime(null);
        else if (storyActive) setStoryActive(false);
        return;
      }

      if (storyActive) {
        if (e.key === "ArrowRight") {
          setChapterIndex((i) => Math.min(STORY_CHAPTERS.length - 1, i + 1));
        } else if (e.key === "ArrowLeft") {
          setChapterIndex((i) => Math.max(0, i - 1));
        }
        return;
      }

      if (e.key === "1") setVizMode("kde");
      else if (e.key === "2") setVizMode("hexbin");
      else if (e.key === "3") setVizMode("choropleth");
      else if (e.key === "4") setVizMode("buildings");
      else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [storyActive, selectedCrime]);

  // 24-hour animated sliding 4-hour window sweep
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setFilters((prev) => {
        const nextStart = prev.hourMax - prev.hourMin > 4 ? 0 : (prev.hourMin + 1) % 21;
        return { ...prev, hourMin: nextStart, hourMax: Math.min(23, nextStart + 3) };
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const filteredCrimes = useMemo(() => {
    if (!bundle) return [];
    return bundle.crimes.features.filter((f) => {
      const p = f.properties;
      if (filters.severity !== "all" && p.category !== filters.severity) return false;
      if (filters.offense !== "all" && p.offense !== filters.offense) return false;
      if (p.hour < filters.hourMin || p.hour > filters.hourMax) return false;
      return true;
    });
  }, [bundle, filters]);

  const hourlyCounts = useMemo(() => {
    const bins = new Array<number>(24).fill(0);
    if (!bundle) return bins;
    for (const f of bundle.crimes.features) {
      const p = f.properties;
      if (filters.severity !== "all" && p.category !== filters.severity) continue;
      if (filters.offense !== "all" && p.offense !== filters.offense) continue;
      if (p.hour >= 0 && p.hour <= 23) bins[p.hour] += 1;
    }
    return bins;
  }, [bundle, filters.severity, filters.offense]);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setActivePreset(preset);
    setPresetVersion((v) => v + 1);
    setControls((prev) => ({
      ...prev,
      pitch: preset.pitch,
      bearing: preset.bearing,
    }));
  }, []);

  const handleChangeControl = useCallback(
    <K extends keyof StyleControls>(key: K, value: StyleControls[K]) => {
      setControls((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleScanCenter = useCallback(() => {
    if (!activePreset) return;
    void runWalkAnalysis(activePreset.lon, activePreset.lat);
  }, [activePreset, runWalkAnalysis]);

  const handleChangeWalkMinutes = useCallback(
    (minutes: number) => {
      setControls((prev) => ({ ...prev, walkMinutes: minutes }));
      if (walkScore) {
        void runWalkAnalysis(walkScore.center[0], walkScore.center[1], minutes);
      }
    },
    [walkScore, runWalkAnalysis],
  );

  const handleExitStory = useCallback(() => {
    setStoryActive(false);
    setSidebarOpen(true);
  }, []);

  const handleStartStory = useCallback(() => {
    setChapterIndex(0);
    setStoryActive(true);
  }, []);

  if (error) {
    return (
      <div className="loading-screen">
        <div>
          <h2 style={{ margin: "0 0 8px", color: "#ef4444" }}>SENTINEL NYC DATA UNAVAILABLE</h2>
          <p style={{ color: "#94a3b8", maxWidth: 460 }}>{error}</p>
        </div>
      </div>
    );
  }

  if (!bundle || !activePreset) {
    return (
      <div className="loading-screen">
        <div>
          <h2 style={{ margin: "0 0 8px", letterSpacing: "0.1em" }}>INITIALIZING SENTINEL NYC…</h2>
          <p style={{ color: "#64748b", fontSize: 12 }}>
            Loading 2,500 NYPD spatiotemporal records &amp; Manhattan 3D footprints
          </p>
        </div>
      </div>
    );
  }

  const legend = LEGEND_META[vizMode];

  return (
    <div className="app-shell">
      <div className="map-stage">
        <MapLibreDeckEngine
          vizMode={vizMode}
          storyCamera={activeStoryChapter?.camera ?? null}
          buildings={bundle.buildings.features}
          filteredCrimes={filteredCrimes}
          controls={controls}
          activePreset={activePreset}
          presetVersion={presetVersion}
          walkScore={walkScore}
          selectedCrime={selectedCrime}
          onMapClick={(lon, lat) => {
            if (!storyActive) void runWalkAnalysis(lon, lat);
          }}
          onSelectCrime={(crime) => {
            if (!storyActive) setSelectedCrime(crime);
          }}
          onHoverInfo={setHoverInfo}
        />
      </div>

      {/* Story-First Entry: clean minimal brand pill + floating StoryTour card */}
      {storyActive ? (
        <>
          <div className="story-brand-pill">
            <span className="brand-dot" />
            <span className="brand-name">SENTINEL NYC</span>
            <span className="story-brand-tag">GUIDED STORY</span>
          </div>

          <StoryTour
            chapterIndex={chapterIndex}
            onChangeChapter={setChapterIndex}
            onExitStory={handleExitStory}
          />
        </>
      ) : (
        <>
          <TopBar
            vizMode={vizMode}
            onChangeVizMode={setVizMode}
            filteredCount={filteredCrimes.length}
            totalCount={bundle.crimes.features.length}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen((open) => !open)}
            onStartStory={handleStartStory}
          />

          <Sidebar
            isOpen={sidebarOpen}
            vizMode={vizMode}
            filters={filters}
            onChangeSeverity={(sev: SeverityFilter) =>
              setFilters((prev) => ({ ...prev, severity: sev }))
            }
            onChangeOffense={(offense: string) => setFilters((prev) => ({ ...prev, offense }))}
            topOffenses={bundle.overview.top_offenses}
            presets={bundle.overview.presets}
            activePreset={activePreset}
            onSelectPreset={handleSelectPreset}
            controls={controls}
            onChangeControl={handleChangeControl}
            walkScore={walkScore}
            walkLoading={walkLoading}
            onScanCenter={handleScanCenter}
            onClearWalkScore={() => setWalkScore(null)}
            onChangeWalkMinutes={handleChangeWalkMinutes}
          />

          {selectedCrime && (
            <IncidentInspector
              crime={selectedCrime}
              onClose={() => setSelectedCrime(null)}
              onAnalyzeAround={(lon, lat) => void runWalkAnalysis(lon, lat)}
            />
          )}

          <TimelineScrubber
            hourlyCounts={hourlyCounts}
            hourMin={filters.hourMin}
            hourMax={filters.hourMax}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onChangeRange={(minH, maxH) => {
              setIsPlaying(false);
              setFilters((prev) => ({ ...prev, hourMin: minH, hourMax: maxH }));
            }}
          />
        </>
      )}

      {/* Mode-Aware Compact Legend */}
      <div className="map-legend" aria-label="Visualization Legend">
        <div className="legend-title">{legend.title}</div>
        <div className={legend.gradientClass} />
        <div className="legend-scale">
          <span>{legend.low}</span>
          <span>{legend.high}</span>
        </div>
        {(vizMode === "buildings" || vizMode === "kde") && (
          <div className="legend-row" style={{ marginTop: 2 }}>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: "#ef4444" }} />
              FEL
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: "#f97316" }} />
              MIS
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: "#eab308" }} />
              VIO
            </span>
          </div>
        )}
      </div>

      {hoverInfo && <div className="hover-banner">{hoverInfo}</div>}
    </div>
  );
}
