import { useMission } from "../store/missionStore";
import { SPECIALIST_META_BY_ROLE } from "../agents/specialistsMeta";

const STATUS_LABEL: Record<string, string> = {
  idle: "in attesa",
  thinking: "ragiona",
  walking: "in cammino",
  talking: "consulta",
  done: "missione conclusa",
};

interface Props {
  onOpenReport: () => void;
}

/**
 * Pill orizzontale "stato · ruolo · passo · progresso" — galleggia nel cielo
 * della scena. Usa la palette editoriale Cielo (Cormorant Garamond + JetBrains Mono).
 */
export function MissionControl({ onOpenReport }: Props): JSX.Element {
  const status = useMission((s) => s.status);
  const step = useMission((s) => s.step);
  const progress = useMission((s) => s.progress);
  const target = useMission((s) => s.currentTarget);
  const finalReport = useMission((s) => s.finalReport);

  const live = status !== "idle";
  const meta = target && target !== "HOME" ? SPECIALIST_META_BY_ROLE[target] : null;
  const ruolo = meta ? meta.label : target === "HOME" ? "Casa" : "—";
  const statoLabel = STATUS_LABEL[status] ?? "in attesa";

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 24,
        padding: "12px 24px",
        background: "rgba(10, 16, 18, 0.55)",
        border: "1px solid rgba(216,206,184,0.16)",
        borderRadius: 999,
        backdropFilter: "blur(8px)",
        color: "#e4dccb",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        whiteSpace: "nowrap",
      }}
      role="status"
      aria-live="polite"
    >
      <InlineKV label="stato">
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 7,
              height: 7,
              borderRadius: 999,
              background: live ? "#87c982" : "#7d7768",
              boxShadow: live ? "0 0 8px rgba(135,201,130,0.45)" : "none",
              flexShrink: 0,
            }}
          />
          {statoLabel}
        </span>
      </InlineKV>

      <Divider />

      <InlineKV label="ruolo">
        <span
          style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontStyle: "italic",
            fontSize: 15,
            color: meta ? "#e8c878" : "#bdb39f",
          }}
        >
          {ruolo}
        </span>
      </InlineKV>

      <Divider />

      <InlineKV label="passo">
        <span style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}>
          {String(step).padStart(2, "0")}
        </span>
      </InlineKV>

      <Divider />

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 9,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#7d7768",
          }}
        >
          progresso
        </span>
        <div
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            width: 180,
            height: 2,
            background: "rgba(216,206,184,0.14)",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: `${progress}%`,
              background: "#e8c878",
              boxShadow: "0 0 8px rgba(232,200,120,0.4)",
              transition: "width .6s cubic-bezier(.2,.7,.3,1)",
            }}
          />
        </div>
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 13,
            color: "#e4dccb",
            minWidth: 36,
            textAlign: "right",
          }}
        >
          {Math.round(progress)}%
        </span>
      </div>

      {finalReport && (
        <>
          <Divider />
          <button
            type="button"
            onClick={onOpenReport}
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 10,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              padding: "6px 12px",
              border: "1px solid rgba(232,200,120,0.5)",
              background: "rgba(232,200,120,0.1)",
              color: "#e8c878",
              borderRadius: 999,
              cursor: "pointer",
            }}
          >
            ↗ report
          </button>
        </>
      )}
    </div>
  );
}

function InlineKV({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
      <span
        style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 9,
          letterSpacing: "0.28em",
          textTransform: "uppercase",
          color: "#7d7768",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 14,
          color: "#e4dccb",
        }}
      >
        {children}
      </span>
    </div>
  );
}

function Divider(): JSX.Element {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 1,
        height: 22,
        background: "rgba(216,206,184,0.16)",
      }}
    />
  );
}
