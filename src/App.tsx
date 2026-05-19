import { useCallback, useEffect, useRef, useState } from "react";
import { CityView } from "./city/CityView";
import { MissionControl } from "./ui/MissionControl";
import { SpecialistsPopover } from "./ui/SpecialistsPopover";
import { AgentLog } from "./ui/AgentLog";
import { ControlBar } from "./ui/ControlBar";
import { ReportModal } from "./ui/ReportModal";
import { runMission } from "./agents/orchestrator";
import { useMission, type Speed } from "./store/missionStore";
import type { SceneApi } from "./city/types";

export function App(): JSX.Element {
  const sceneRef = useRef<SceneApi | null>(null);
  const speed = useMission((s) => s.speed);
  const setObjective = useMission((s) => s.setObjective);
  const pushLog = useMission((s) => s.pushLog);
  const finalReport = useMission((s) => s.finalReport);
  const objective = useMission((s) => s.objective);
  const step = useMission((s) => s.step);
  const [sceneReady, setSceneReady] = useState(false);
  const [logExpanded, setLogExpanded] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const lastReportRef = useRef<string | null>(null);

  // auto-open report on FINISH
  useEffect(() => {
    if (finalReport && finalReport !== lastReportRef.current) {
      lastReportRef.current = finalReport;
      setReportOpen(true);
    }
  }, [finalReport]);

  // Escape closes the expanded log overlay
  useEffect(() => {
    if (!logExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLogExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [logExpanded]);

  // Escape exits the expanded map
  useEffect(() => {
    if (!mapExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMapExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mapExpanded]);

  const onSceneReady = useCallback((api: SceneApi) => {
    sceneRef.current = api;
    setSceneReady(true);
  }, []);

  const handleStart = useCallback(
    (text: string) => {
      const api = sceneRef.current;
      if (!api) {
        pushLog({
          kind: "error",
          actor: "SYSTEM",
          title: "Mappa non ancora pronta",
          body: "Aspetta che la città finisca di caricarsi e riprova.",
        });
        return;
      }
      setObjective(text);
      void runMission({ scene: api, objective: text });
    },
    [setObjective, pushLog],
  );

  const handleReset = useCallback(() => {
    sceneRef.current?.reset();
  }, []);

  const apiKeyMissing = !import.meta.env.VITE_GEMINI_API_KEY;

  return (
    <div className="h-screen w-screen flex flex-col bg-ink overflow-hidden">
      <a href="#main-content" className="skip-link">
        Vai al contenuto principale
      </a>
      {/* HEADER */}
      <header className="shrink-0 px-6 py-3 flex items-center gap-4 border-b border-paper-edge/50 bg-gradient-to-r from-ink-deep via-paper to-ink-deep relative">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-2xl font-light italic text-cream tracking-tight m-0"
              style={{ fontVariationSettings: '"opsz" 96, "SOFT" 50' }}>
            Agent City
          </h1>
          <span className="font-mono text-[10px] uppercase tracking-wider3 text-cream-deep" aria-hidden="true">
            atelier dell'orchestrazione
          </span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span
            role="status"
            aria-live="polite"
            className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border ${
              sceneReady
                ? "bg-sage/15 text-sage border-sage/40"
                : "bg-paper-edge text-cream-deep border-paper-edge"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${
                sceneReady ? "bg-sage animate-pulse-soft" : "bg-cream-deep/50"
              }`}
            />
            {sceneReady ? "ready" : "loading…"}
          </span>
          {apiKeyMissing && (
            <span role="alert" className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border bg-rose/15 text-rose-300 border-rose/40">
              api key mancante
            </span>
          )}
          <span className="font-mono text-[10px] text-cream-deep hidden md:inline" aria-hidden="true">
            Gemini 2.0 Flash · 10 specialisti
          </span>
          <SpecialistsPopover />
        </div>
      </header>

      <main id="main-content" className="flex-1 min-h-0 flex p-4 gap-4 overflow-hidden">
        {/* MAP — inline (aspect-locked) o fullscreen overlay, stesso nodo
            DOM in entrambi i casi per non perdere lo stato di CityView. */}
        <div
          className={
            mapExpanded
              ? "fixed inset-0 z-40 p-6 bg-ink-deep/95 backdrop-blur-md flex items-center justify-center animate-fade-up"
              : "h-full shrink-0"
          }
          style={mapExpanded ? { overscrollBehavior: "contain" } : undefined}
          onClick={mapExpanded ? () => setMapExpanded(false) : undefined}
        >
          <div
            role={mapExpanded ? "dialog" : undefined}
            aria-modal={mapExpanded ? true : undefined}
            aria-label={mapExpanded ? "Mappa a tutto schermo" : undefined}
            className="relative rounded-2xl overflow-hidden border border-paper-edge shadow-glass"
            style={{
              aspectRatio: "1240 / 860",
              height: "100%",
              ...(mapExpanded
                ? { maxWidth: "100%", overscrollBehavior: "contain" }
                : {}),
            }}
            onClick={mapExpanded ? (e) => e.stopPropagation() : undefined}
          >
            <CityView onReady={onSceneReady} speed={speed as Speed} />
            <button
              type="button"
              onClick={() => setMapExpanded((v) => !v)}
              title={mapExpanded ? "Riduci mappa (Esc)" : "Espandi mappa"}
              aria-label={mapExpanded ? "Riduci mappa" : "Espandi mappa"}
              aria-expanded={mapExpanded}
              className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-ink-deep/85 backdrop-blur border border-paper-edge/80 text-cream-dim hover:text-cream hover:border-gold/60 shadow-glass-sm flex items-center justify-center font-mono text-base leading-none"
            >
              <span aria-hidden="true">{mapExpanded ? "▭" : "⛶"}</span>
            </button>
          </div>
        </div>

        {/* SIDE PANELS — nascosti quando la mappa è espansa */}
        {!mapExpanded && (
          <div className="flex-1 min-w-0 flex gap-4 min-h-0">
            <div className="flex-1 min-w-0 flex flex-col gap-4 min-h-0">
              <MissionControl onOpenReport={() => setReportOpen(true)} />
            </div>
            <div className="flex-1 min-w-0 flex flex-col min-h-0">
              <AgentLog onToggleExpand={() => setLogExpanded(true)} />
            </div>
          </div>
        )}
      </main>

      {/* FOOTER / CONTROL BAR */}
      <footer className="shrink-0 px-4 pb-4">
        <ControlBar onStart={handleStart} onReset={handleReset} />
      </footer>

      {/* OVERLAYS */}
      {logExpanded && (
        <div
          role="presentation"
          className="fixed inset-0 z-40 bg-ink-deep/85 backdrop-blur-md p-8 flex animate-fade-up"
          style={{ overscrollBehavior: "contain" }}
          onClick={() => setLogExpanded(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Agent log a tutto schermo"
            className="flex-1 flex flex-col max-w-5xl mx-auto"
            onClick={(e) => e.stopPropagation()}
            style={{ overscrollBehavior: "contain" }}
          >
            <AgentLog expanded onToggleExpand={() => setLogExpanded(false)} />
          </div>
        </div>
      )}

      {reportOpen && finalReport && (
        <ReportModal
          report={finalReport}
          objective={objective}
          step={step}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
