import { useMission } from "../store/missionStore";

const STATUS_CFG: Record<string, { label: string; dot: string; chip: string }> =
  {
    idle: {
      label: "in attesa",
      dot: "bg-cream-deep",
      chip: "text-cream-deep",
    },
    thinking: {
      label: "ragiona",
      dot: "bg-gold",
      chip: "text-gold-bright",
    },
    walking: {
      label: "cammina",
      dot: "bg-clay",
      chip: "text-clay",
    },
    talking: {
      label: "consulta",
      dot: "bg-sage",
      chip: "text-sage",
    },
    done: {
      label: "missione conclusa",
      dot: "bg-sage",
      chip: "text-sage",
    },
  };

interface Props {
  onOpenReport: () => void;
}

export function MissionControl({ onOpenReport }: Props): JSX.Element {
  const objective = useMission((s) => s.objective);
  const status = useMission((s) => s.status);
  const step = useMission((s) => s.step);
  const progress = useMission((s) => s.progress);
  const target = useMission((s) => s.currentTarget);
  const finalReport = useMission((s) => s.finalReport);

  const cfg = STATUS_CFG[status] ?? STATUS_CFG["idle"]!;

  return (
    <div className="bg-paper/95 backdrop-blur-sm border border-paper-edge rounded-2xl p-5 shadow-glass-sm relative">
      {/* decorative corner */}
      <div aria-hidden="true" className="absolute top-3 right-3 w-12 h-12 border-t border-r border-gold/30 rounded-tr-xl pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-3 left-3 w-12 h-12 border-b border-l border-gold/30 rounded-bl-xl pointer-events-none" />

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-xs font-light italic text-cream-dim smallcap">
          mission control
        </h2>
        {finalReport && (
          <button
            type="button"
            onClick={onOpenReport}
            className="hover-pop font-mono text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full bg-gold/15 hover:bg-gold/25 border border-gold/40 text-gold-bright font-medium"
          >
            ↗ apri report
          </button>
        )}
      </div>

      {/* Objective in display serif italic — gives it editorial gravitas */}
      <div className="mb-4">
        <div className="font-mono text-[9px] uppercase tracking-wider3 text-cream-deep mb-1">
          obiettivo
        </div>
        {objective ? (
          <p className="font-display text-[15px] text-cream leading-snug italic"
             style={{ fontVariationSettings: '"opsz" 36' }}>
            «&thinsp;{objective}&thinsp;»
          </p>
        ) : (
          <p className="font-display italic text-cream-deep/70 text-sm">
            nessun obiettivo impostato
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider3 text-cream-deep mb-1.5">
            stato
          </div>
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            <span aria-hidden="true" className={`w-2 h-2 rounded-full ${cfg.dot} animate-pulse-soft`} />
            <span className={`font-mono text-xs ${cfg.chip}`}>
              {cfg.label}
            </span>
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider3 text-cream-deep mb-1.5">
            passo
          </div>
          <div className="font-mono text-xs text-cream tabular">
            <span className="text-gold-bright text-sm">{step.toString().padStart(2, "0")}</span>
            {target && (
              <span className="text-cream-deep ml-2">→ {target}</span>
            )}
          </div>
        </div>
      </div>

      <div>
        <div className="flex justify-between font-mono text-[9px] uppercase tracking-wider3 text-cream-deep mb-1.5">
          <span>progresso</span>
          <span className="tabular text-gold-bright" aria-hidden="true">{progress}%</span>
        </div>
        <div
          className="h-1.5 bg-ink-deep rounded-full overflow-hidden border border-paper-edge/50"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso missione"
        >
          <div
            className="h-full bg-gradient-to-r from-gold via-gold-bright to-sage ease-out"
            style={{ width: `${progress}%`, transition: "width 600ms ease-out" }}
          />
        </div>
      </div>
    </div>
  );
}
