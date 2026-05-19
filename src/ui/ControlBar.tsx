import { useState } from "react";
import { useMission, type Speed } from "../store/missionStore";

interface Props {
  onStart: (objective: string) => void;
  onReset?: () => void;
}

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
];

export function ControlBar({ onStart, onReset }: Props): JSX.Element {
  const [text, setText] = useState("");
  const runState = useMission((s) => s.runState);
  const setRunState = useMission((s) => s.setRunState);
  const speed = useMission((s) => s.speed);
  const setSpeed = useMission((s) => s.setSpeed);
  const saved = useMission((s) => s.saved);
  const saveCurrent = useMission((s) => s.saveCurrent);
  const deleteSaved = useMission((s) => s.deleteSaved);
  const objective = useMission((s) => s.objective);
  const clearLog = useMission((s) => s.clearLog);
  const resetStep = useMission((s) => s.resetStep);
  const setProgress = useMission((s) => s.setProgress);
  const setStatus = useMission((s) => s.setStatus);
  const setFinalReport = useMission((s) => s.setFinalReport);
  const setObjective = useMission((s) => s.setObjective);

  const isRunning = runState === "running";
  const isPaused = runState === "paused";
  const canStart = !isRunning && !isPaused && text.trim().length > 5;

  const handleStart = () => {
    if (!canStart) return;
    clearLog();
    resetStep();
    setProgress(0);
    setStatus("idle");
    setFinalReport(null);
    onStart(text.trim());
  };

  const handlePauseResume = () => {
    if (isRunning) setRunState("paused");
    else if (isPaused) setRunState("running");
  };

  const handleReset = () => {
    setRunState("idle");
    clearLog();
    resetStep();
    setProgress(0);
    setStatus("idle");
    setFinalReport(null);
    onReset?.();
  };

  return (
    <div className="bg-paper/95 backdrop-blur-sm border border-paper-edge rounded-2xl p-4 shadow-glass-sm space-y-3">
      {/* Preset chips */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-mono text-[9px] uppercase tracking-wider3 text-cream-deep mr-1">
          preset
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setText(p.text)}
            className="hover-pop font-mono text-[10px] px-2.5 py-1 rounded-full bg-ink-deep border border-paper-edge text-cream-dim hover:text-cream hover:border-gold/40"
          >
            ✦ {p.label}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <div className="flex-1 relative">
          <label htmlFor="objective-input" className="sr-only">
            Obiettivo per l'Orchestrator
          </label>
          <textarea
            id="objective-input"
            name="objective"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="«&thinsp;Scrivi qui un obiettivo per l'Orchestrator…&thinsp;»"
            rows={2}
            autoComplete="off"
            spellCheck
            className="w-full px-4 py-3 font-display text-[15px] italic bg-ink-deep border border-paper-edge rounded-xl resize-none text-cream placeholder:text-cream-deep/50 focus:outline-none focus:border-gold/50 focus:ring-2 focus:ring-gold/20 transition leading-snug"
            style={{ fontVariationSettings: '"opsz" 36' }}
            disabled={isRunning}
          />
          <span className="absolute bottom-2 right-3 font-mono text-[9px] text-cream-deep/60 tabular" aria-hidden="true">
            {text.length} char
          </span>
        </div>

        <div className="flex flex-col gap-2 w-36">
          <button
            type="button"
            onClick={handleStart}
            disabled={!canStart}
            className="hover-pop font-mono text-[11px] uppercase tracking-wider font-bold px-3 py-2.5 rounded-xl bg-gold hover:bg-gold-bright text-ink shadow-gold-glow disabled:bg-paper-edge disabled:text-cream-deep disabled:shadow-none transition"
          >
            ▶ avvia
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handlePauseResume}
              disabled={!isRunning && !isPaused}
              title={isPaused ? "Riprendi missione" : "Metti in pausa"}
              aria-label={isPaused ? "Riprendi missione" : "Metti in pausa"}
              className="font-mono text-[10px] px-2 py-1.5 rounded-lg bg-ink-deep border border-paper-edge text-cream-dim hover:text-cream disabled:opacity-40"
            >
              <span aria-hidden="true">{isPaused ? "⏵" : "⏸"}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Azzera missione"
              aria-label="Azzera missione"
              className="font-mono text-[10px] px-2 py-1.5 rounded-lg bg-ink-deep border border-paper-edge text-cream-dim hover:text-cream"
            >
              <span aria-hidden="true">↺</span>
            </button>
          </div>
        </div>
      </div>

      {/* Speed + saved missions */}
      <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-paper-edge/40">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] uppercase tracking-wider3 text-cream-deep">
            velocità
          </span>
          <div className="flex bg-ink-deep rounded-full p-0.5 border border-paper-edge">
            {([0.25, 0.5, 1, 2, 4] as Speed[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`font-mono text-[10px] px-2 py-1 rounded-full transition tabular ${
                  speed === s
                    ? "bg-gold text-ink font-bold"
                    : "text-cream-deep hover:text-cream"
                }`}
                title={s < 1 ? `Rallentato a ${s}×` : `Velocità ${s}×`}
              >
                {s < 1 ? `${s}` : `${s}×`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (objective) saveCurrent();
            }}
            disabled={!objective}
            className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-ink-deep border border-paper-edge text-cream-dim hover:text-cream disabled:opacity-40"
            title="Salva missione corrente"
          >
            ✦ salva
          </button>
          {saved.length > 0 && (
            <select
              aria-label="Carica o elimina una missione salvata"
              className="font-mono text-[10px] px-2 py-1 rounded-full bg-ink-deep border border-paper-edge text-cream-dim max-w-[260px] focus:outline-none focus:border-gold/40"
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                if (val.startsWith("del:")) {
                  deleteSaved(val.slice(4));
                } else {
                  const item = saved.find((m) => m.id === val);
                  if (item) {
                    setObjective(item.objective);
                    setText(item.objective);
                    handleReset();
                  }
                }
                e.target.value = "";
              }}
              defaultValue=""
            >
              <option value="" disabled>
                ⟲ salvate ({saved.length})
              </option>
              {saved.map((m) => (
                <option key={m.id} value={m.id}>
                  {new Date(m.ts).toLocaleString("it-IT", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · {m.objective.slice(0, 40)}
                  {m.objective.length > 40 ? "…" : ""}
                </option>
              ))}
              {saved.map((m) => (
                <option key={`del-${m.id}`} value={`del:${m.id}`}>
                  ✕ elimina · {m.objective.slice(0, 30)}…
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}
