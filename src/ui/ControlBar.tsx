import { useMission, type Speed } from "../store/missionStore";

const PRESETS: { label: string; text: string }[] = [
  {
    label: "Lancio prodotto",
    text: "Pianifica un evento di lancio per un nuovo smartwatch sostenibile rivolto a runner over 35: tema, target, agenda 90 minuti, claim di comunicazione e budget orientativo.",
  },
  {
    label: "Mini-report di mercato",
    text: "Produci un mini-report (5 punti) sullo stato dell'adozione enterprise degli agenti AI nel 2026, con 2 statistiche concrete e una raccomandazione operativa.",
  },
  {
    label: "Idea startup",
    text: "Genera 3 idee di startup B2B basate su agenti AI per il settore retail europeo. Per ciascuna: problema, soluzione in una frase, mercato e rischio principale.",
  },
  {
    label: "Brief strategico",
    text: "Costruisci un brief strategico per una piattaforma SaaS che semplifica la gestione dei dipendenti remoti: insight di mercato, posizionamento, MVP e go-to-market.",
  },
];

const SPEEDS: Speed[] = [0.25, 0.5, 1, 2, 4];

interface Props {
  /** testo del draft obiettivo (gestito in App) */
  draft: string;
  /** chiamato quando l'utente clicca un preset */
  onPresetSelect: (text: string) => void;
  /** invoca il run della missione */
  onStart: () => void;
  /** azzera log/step e riporta l'agente a casa */
  onReset: () => void;
}

export function ControlBar({
  draft,
  onPresetSelect,
  onStart,
  onReset,
}: Props): JSX.Element {
  const runState = useMission((s) => s.runState);
  const setRunState = useMission((s) => s.setRunState);
  const speed = useMission((s) => s.speed);
  const setSpeed = useMission((s) => s.setSpeed);
  const clearLog = useMission((s) => s.clearLog);
  const resetStep = useMission((s) => s.resetStep);
  const setProgress = useMission((s) => s.setProgress);
  const setStatus = useMission((s) => s.setStatus);
  const setFinalReport = useMission((s) => s.setFinalReport);

  const isRunning = runState === "running";
  const isPaused = runState === "paused";
  const canStart = !isRunning && !isPaused && draft.trim().length > 5;

  const handlePauseResume = (): void => {
    if (isRunning) setRunState("paused");
    else if (isPaused) setRunState("running");
  };

  const handleHardReset = (): void => {
    setRunState("idle");
    clearLog();
    resetStep();
    setProgress(0);
    setStatus("idle");
    setFinalReport(null);
    onReset();
  };

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "0 32px",
        borderTop: "1px solid rgba(216,206,184,0.10)",
        background:
          "linear-gradient(to bottom, rgba(8,12,14,0.6), #06090a)",
        color: "#e4dccb",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
      }}
    >
      {/* ─── LEFT · PRESETS ─── */}
      <Group label="preset">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={isRunning}
              onClick={() => onPresetSelect(p.text)}
              title={p.text}
              style={{
                ...presetChipStyle,
                opacity: isRunning ? 0.45 : 1,
                cursor: isRunning ? "not-allowed" : "pointer",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </Group>

      <Sep />

      {/* ─── CENTER · VELOCITÀ ─── */}
      <Group label="velocità">
        <div style={{ display: "flex", gap: 3 }}>
          {SPEEDS.map((s) => {
            const active = speed === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                title={`Velocità ${s}×`}
                style={{
                  ...velSegment,
                  ...(active ? velSegmentActive : {}),
                }}
              >
                {s < 1 ? `${s}` : `${s}×`}
              </button>
            );
          })}
        </div>
      </Group>

      <div style={{ flex: 1 }} />

      {/* ─── RIGHT · PAUSA / RESTART + AVVIA (primario) ─── */}
      <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
        <button
          type="button"
          onClick={handlePauseResume}
          disabled={!isRunning && !isPaused}
          title={isPaused ? "Riprendi missione" : "Metti in pausa"}
          aria-label={isPaused ? "Riprendi missione" : "Metti in pausa"}
          style={{
            ...secondaryBtnStyle,
            opacity: !isRunning && !isPaused ? 0.4 : 1,
            cursor: !isRunning && !isPaused ? "not-allowed" : "pointer",
          }}
        >
          {isPaused ? <PlayIcon /> : <PauseIcon />}
        </button>
        <button
          type="button"
          onClick={handleHardReset}
          title="Azzera missione"
          aria-label="Azzera missione"
          style={secondaryBtnStyle}
        >
          <RestartIcon />
        </button>
        <button
          type="button"
          onClick={onStart}
          disabled={!canStart}
          aria-label="Avvia missione"
          style={{
            ...avviaBtnStyle,
            opacity: canStart ? 1 : 0.4,
            cursor: canStart ? "pointer" : "not-allowed",
          }}
        >
          <PlayIcon />
          <span>Avvia</span>
        </button>
      </div>
    </div>
  );
}

// ─── sub-components ─────────────────────────────────────────────────────

function Group({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={kvLabelStyle}>{label}</div>
      {children}
    </div>
  );
}

function Sep(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 1,
        height: 54,
        background: "rgba(216,206,184,0.10)",
      }}
    />
  );
}

// ─── styles ──────────────────────────────────────────────────────────────

const kvLabelStyle: React.CSSProperties = {
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 11,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  color: "#7d7768",
};

const presetChipStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "7px 14px 6px",
  border: "1px solid rgba(216,206,184,0.16)",
  borderRadius: 999,
  background: "rgba(20,26,24,0.4)",
  color: "#e4dccb",
  fontFamily: '"Cormorant Garamond", Georgia, serif',
  fontSize: 14,
  fontStyle: "italic",
  cursor: "pointer",
};

const avviaBtnStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "12px 34px",
  minWidth: 170,
  border: "1px solid rgba(232,200,120,0.6)",
  borderRadius: 6,
  background: "rgba(232,200,120,0.08)",
  color: "#e8c878",
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 13,
  fontWeight: 500,
  letterSpacing: "0.28em",
  textTransform: "uppercase",
  justifyContent: "center",
};

const secondaryBtnStyle: React.CSSProperties = {
  // stessa altezza dell'AVVIA, affiancabili sulla stessa riga
  minWidth: 52,
  padding: "12px 16px",
  border: "1px solid rgba(216,206,184,0.24)",
  borderRadius: 6,
  background: "rgba(20,26,24,0.6)",
  color: "#e4dccb",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

const velSegment: React.CSSProperties = {
  padding: "7px 11px 6px",
  border: "1px solid rgba(216,206,184,0.14)",
  borderRadius: 4,
  background: "rgba(20,26,24,0.4)",
  color: "#bdb39f",
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 12,
  fontWeight: 500,
  cursor: "pointer",
};

const velSegmentActive: React.CSSProperties = {
  background: "#e8c878",
  color: "#1a1a14",
  borderColor: "#e8c878",
};

function PlayIcon(): JSX.Element {
  return (
    <svg width={13} height={13} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 2 L10 6 L3 10 Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon(): JSX.Element {
  return (
    <svg width={12} height={12} viewBox="0 0 10 10" aria-hidden="true">
      <rect x={2} y={2} width={2} height={6} fill="currentColor" />
      <rect x={6} y={2} width={2} height={6} fill="currentColor" />
    </svg>
  );
}

function RestartIcon(): JSX.Element {
  return (
    <svg width={13} height={13} viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M3 6 A3 3 0 1 1 6 9"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <path
        d="M3 4 L3 7 L6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

