import { useCallback, useEffect, useRef, useState } from "react";
import { CityView } from "./city/CityView";
import { buildCityMap } from "./city/mapConfig";
import { MissionControl } from "./ui/MissionControl";
import { AgentLog } from "./ui/AgentLog";
import { ControlBar } from "./ui/ControlBar";
import { ReportModal } from "./ui/ReportModal";
import { SpecialistsPopover } from "./ui/SpecialistsPopover";
import { runMission } from "./agents/orchestrator";
import { useMission, type Speed } from "./store/missionStore";
import type { SceneApi } from "./city/types";

const CONTROL_BAR_H = 96;

export function App(): JSX.Element {
  const sceneRef = useRef<SceneApi | null>(null);
  const speed = useMission((s) => s.speed);
  const setObjective = useMission((s) => s.setObjective);
  const pushLog = useMission((s) => s.pushLog);
  const finalReport = useMission((s) => s.finalReport);
  const objective = useMission((s) => s.objective);
  const step = useMission((s) => s.step);
  const runState = useMission((s) => s.runState);
  // Pill visibile non solo durante run/pause ma anche dopo (finished/error)
  // così l'utente vede il progresso finale e il bottone report.
  // Quando idle, mostriamo l'obiettivo al suo posto.
  const pillShown = runState !== "idle";

  const [sceneReady, setSceneReady] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [logExpanded, setLogExpanded] = useState(false);
  const [draft, setDraft] = useState("");
  const lastReportRef = useRef<string | null>(null);

  const mapData = useRef(buildCityMap()).current;

  useEffect(() => {
    if (finalReport && finalReport !== lastReportRef.current) {
      lastReportRef.current = finalReport;
      setReportOpen(true);
    }
  }, [finalReport]);

  useEffect(() => {
    if (!logExpanded) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setLogExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [logExpanded]);

  const onSceneReady = useCallback((api: SceneApi) => {
    sceneRef.current = api;
    setSceneReady(true);
  }, []);

  const handleStart = useCallback((): void => {
    const text = draft.trim();
    if (!text || text.length <= 5) return;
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
    useMission.getState().clearLog();
    useMission.getState().resetStep();
    useMission.getState().setProgress(0);
    useMission.getState().setStatus("idle");
    useMission.getState().setFinalReport(null);
    setObjective(text);
    void runMission({ scene: api, objective: text });
  }, [draft, setObjective, pushLog]);

  const handleReset = useCallback((): void => {
    sceneRef.current?.reset();
  }, []);

  const apiKeyMissing = !import.meta.env.VITE_GEMINI_API_KEY;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#06090a",
        color: "#e4dccb",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <a href="#main-content" className="skip-link">
        Vai al contenuto principale
      </a>

      {/* ─── CITY AREA — fills the viewport above the control bar ─── */}
      <div
        id="main-content"
        style={{
          flex: 1,
          position: "relative",
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <CityView
          onReady={onSceneReady}
          speed={speed as Speed}
          map={mapData}
        />

        {/* top chrome */}
        <TopChrome ready={sceneReady} apiKeyMissing={apiKeyMissing} />

        {/* OBIETTIVO nel cielo — si vede quando la missione è idle.
            Quando la missione è attiva svanisce e lascia il posto alla pill. */}
        <div
          aria-hidden={pillShown}
          style={{
            position: "absolute",
            top: 90,
            left: "50%",
            width: "min(880px, calc(100vw - 80px))",
            textAlign: "center",
            zIndex: 4,
            opacity: pillShown ? 0 : 1,
            transform: pillShown
              ? "translate(-50%, -12px) scale(0.96)"
              : "translateX(-50%)",
            pointerEvents: pillShown ? "none" : "auto",
            transition:
              "opacity .5s cubic-bezier(.2,.7,.3,1), transform .5s cubic-bezier(.2,.7,.3,1)",
          }}
        >
          <label
            htmlFor="sky-objective"
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 9,
              letterSpacing: "0.42em",
              textTransform: "uppercase",
              color: "#9c9485",
              display: "block",
            }}
          >
            obiettivo · premi ↵ per inviare
          </label>
          <input
            id="sky-objective"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleStart();
              }
            }}
            placeholder="« Scrivi una missione per l'Orchestrator… »"
            autoComplete="off"
            spellCheck
            style={{
              marginTop: 10,
              width: "100%",
              background: "transparent",
              border: "none",
              borderBottom: "1px solid rgba(216,206,184,0.22)",
              outline: "none",
              color: "#e4dccb",
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: "clamp(18px, 1.7vw, 26px)",
              fontStyle: "italic",
              lineHeight: 1.25,
              textAlign: "center",
              padding: "2px 12px 8px",
            }}
          />
        </div>

        {/* MISSION CONTROL pill — appare quando la missione parte / finisce */}
        <div
          aria-hidden={!pillShown}
          style={{
            position: "absolute",
            top: 90,
            left: "50%",
            zIndex: 4,
            opacity: pillShown ? 1 : 0,
            transform: pillShown
              ? "translateX(-50%)"
              : "translate(-50%, 12px) scale(0.96)",
            pointerEvents: pillShown ? "auto" : "none",
            transition:
              "opacity .5s cubic-bezier(.2,.7,.3,1) .05s, transform .5s cubic-bezier(.2,.7,.3,1) .05s",
          }}
        >
          <MissionControl onOpenReport={() => setReportOpen(true)} />
        </div>

        {/* agent log strip — pinned just above the control bar */}
        <div
          style={{
            position: "absolute",
            left: 36,
            right: 36,
            bottom: 16,
            height: 124,
          }}
        >
          <AgentLog
            variant="strip"
            onToggleExpand={() => setLogExpanded(true)}
          />
        </div>
      </div>

      {/* ─── CONTROL BAR — pinned at the viewport bottom ─── */}
      <div
        style={{
          height: CONTROL_BAR_H,
          flexShrink: 0,
        }}
      >
        <ControlBar
          draft={draft}
          onPresetSelect={setDraft}
          onStart={handleStart}
          onReset={handleReset}
        />
      </div>

      {/* ─── OVERLAYS ─── */}
      {logExpanded && (
        <div
          role="presentation"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            background: "rgba(6,9,10,0.92)",
            backdropFilter: "blur(10px)",
            padding: 40,
            display: "flex",
            alignItems: "stretch",
            justifyContent: "center",
            overscrollBehavior: "contain",
          }}
          onClick={() => setLogExpanded(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Agent log a tutto schermo"
            style={{
              flex: 1,
              maxWidth: 1200,
              display: "flex",
              flexDirection: "column",
              overscrollBehavior: "contain",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <AgentLog
              variant="panel"
              expanded
              onToggleExpand={() => setLogExpanded(false)}
            />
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

// ─── Top chrome ──────────────────────────────────────────────────────────

function TopChrome({
  ready,
  apiKeyMissing,
}: {
  ready: boolean;
  apiKeyMissing: boolean;
}): JSX.Element {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 36px",
        pointerEvents: "none",
        zIndex: 5,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
        <h1
          style={{
            margin: 0,
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontStyle: "italic",
            fontWeight: 400,
            fontSize: 28,
            color: "#e4dccb",
            letterSpacing: "0.005em",
            lineHeight: 1,
          }}
        >
          Agent City
        </h1>
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 9,
            letterSpacing: "0.32em",
            textTransform: "uppercase",
            color: "#7d7768",
          }}
        >
          atelier dell'orchestrazione
        </span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          pointerEvents: "auto",
        }}
      >
        <span
          role="status"
          aria-live="polite"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            border: `1px solid ${
              ready ? "rgba(135,201,130,0.45)" : "rgba(216,206,184,0.18)"
            }`,
            borderRadius: 999,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 9.5,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: ready ? "#87c982" : "#bdb39f",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: ready ? "#87c982" : "#7d7768",
              boxShadow: ready ? "0 0 8px rgba(135,201,130,0.55)" : "none",
            }}
          />
          {ready ? "ready" : "loading…"}
        </span>
        {apiKeyMissing && (
          <span
            role="alert"
            style={{
              padding: "6px 12px",
              border: "1px solid rgba(201,115,105,0.5)",
              borderRadius: 999,
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 9.5,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "#e8a39d",
              background: "rgba(201,115,105,0.1)",
            }}
          >
            api key mancante
          </span>
        )}
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 9.5,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#7d7768",
          }}
        >
          Gemini 2.0 Flash · 10 specialisti
        </span>
        <SpecialistsPopover />
      </div>
    </div>
  );
}

