import { useEffect, useRef, useState } from "react";
import { useMission } from "../store/missionStore";
import type { LogEntry, LogEntryKind } from "../agents/types";

const KIND_COLOR: Record<LogEntryKind, string> = {
  user: "#c98c70",
  thought: "#e8c878",
  decision: "#e8c878",
  tool_call: "#bdb39f",
  tool_result: "#87c982",
  specialist: "#e4dccb",
  system: "#7d7768",
  error: "#c97369",
};

const KIND_LABEL: Record<LogEntryKind, string> = {
  user: "user",
  thought: "thought",
  decision: "decision",
  tool_call: "tool · call",
  tool_result: "tool · result",
  specialist: "specialist",
  system: "system",
  error: "error",
};

interface Props {
  /** "strip" = striscia orizzontale sul terreno · "panel" = espanso full-screen */
  variant?: "strip" | "panel";
  onToggleExpand?: () => void;
  expanded?: boolean;
}

export function AgentLog({
  variant = "strip",
  onToggleExpand,
  expanded = false,
}: Props): JSX.Element {
  const log = useMission((s) => s.log);
  const [filter, setFilter] = useState<LogEntryKind | "all">("all");
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Auto-scroll del pannello espanso: sempre alla fine quando arrivano nuove entry.
  useEffect(() => {
    if (variant !== "panel") return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [log, variant]);

  const filtered =
    filter === "all" ? log : log.filter((e) => e.kind === filter);

  if (variant === "strip") {
    // Ultimi 4 entry, ordine "latest first"
    const latest = [...filtered].reverse().slice(0, 4);
    return (
      <div
        style={{
          height: "100%",
          padding: "12px 22px 14px",
          background:
            "linear-gradient(to bottom, rgba(8,12,14,0.55), rgba(8,12,14,0.85))",
          border: "1px solid rgba(216,206,184,0.10)",
          borderRadius: 10,
          backdropFilter: "blur(6px)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
          overflow: "hidden",
          color: "#e4dccb",
          fontFamily: '"Cormorant Garamond", Georgia, serif',
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontStyle: "italic",
              fontSize: 19,
              color: "#e4dccb",
            }}
          >
            agent log
          </span>
          <span
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "#7d7768",
            }}
          >
            {log.length} eventi
          </span>
          <div
            style={{
              flex: 1,
              height: 1,
              background: "rgba(216,206,184,0.10)",
              marginLeft: 6,
            }}
          />
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title="Espandi log"
              aria-label="Espandi log"
              style={smallIconStyle}
            >
              ⤢
            </button>
          )}
        </div>

        <div
          style={{
            display: "flex",
            gap: 18,
            alignItems: "flex-start",
            flex: 1,
            overflow: "hidden",
          }}
        >
          {latest.length === 0 ? (
            <div
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontStyle: "italic",
                fontSize: 17,
                color: "#7d7768",
              }}
            >
              L'orchestrator attende un obiettivo…
            </div>
          ) : (
            latest.map((e, i) => (
              <LogChip
                key={e.id}
                entry={e}
                isLast={i >= latest.length - 1}
                fade={1 - i * 0.22}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  // PANEL variant — full-screen list
  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "rgba(10, 16, 18, 0.95)",
        border: "1px solid rgba(216,206,184,0.16)",
        borderRadius: 12,
        backdropFilter: "blur(8px)",
        color: "#e4dccb",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "16px 22px",
          borderBottom: "1px solid rgba(216,206,184,0.12)",
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexShrink: 0,
        }}
      >
        <span style={{ fontStyle: "italic", fontSize: 22 }}>agent log</span>
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 11,
            color: "#7d7768",
          }}
        >
          {filtered.length}/{log.length}
        </span>
        <div style={{ flex: 1 }} />
        <select
          aria-label="Filtra log"
          value={filter}
          onChange={(e) => setFilter(e.target.value as LogEntryKind | "all")}
          style={dropdownStyle}
        >
          <option value="all">tutti</option>
          <option value="decision">decisioni</option>
          <option value="thought">pensieri</option>
          <option value="specialist">specialisti</option>
          <option value="tool_call">tool calls</option>
          <option value="tool_result">tool results</option>
          <option value="error">errori</option>
        </select>
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? "Chiudi" : "Espandi"}
            style={smallIconStyle}
          >
            {expanded ? "▭" : "⤢"}
          </button>
        )}
      </div>

      <div
        ref={scrollerRef}
        role="log"
        aria-live="polite"
        className="log-scroll"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "18px 22px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {filtered.length === 0 ? (
          <div
            style={{
              fontStyle: "italic",
              fontSize: 16,
              color: "#7d7768",
            }}
          >
            {log.length === 0
              ? "L'orchestrator attende un obiettivo…"
              : "Nessuna entry con questo filtro."}
          </div>
        ) : (
          filtered.map((e) => (
            <LogEntryRow
              key={e.id}
              entry={e}
              isExpanded={!!expandedRows[e.id]}
              onToggle={() =>
                setExpandedRows((m) => ({ ...m, [e.id]: !m[e.id] }))
              }
            />
          ))
        )}
      </div>
    </div>
  );
}

function LogChip({
  entry,
  isLast,
  fade,
}: {
  entry: LogEntry;
  isLast: boolean;
  fade: number;
}): JSX.Element {
  const c = KIND_COLOR[entry.kind];
  const time = new Date(entry.ts).toLocaleTimeString("it-IT", {
    hour12: false,
  });
  return (
    <div
      style={{
        flex: "1 1 0",
        minWidth: 0,
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        paddingRight: 14,
        borderRight: !isLast ? "1px solid rgba(216,206,184,0.08)" : "none",
        opacity: Math.max(0.35, fade),
      }}
    >
      <div
        style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 11,
          color: "#7d7768",
          marginTop: 3,
          flex: "0 0 auto",
        }}
      >
        {time}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            aria-hidden="true"
            style={{
              width: 5,
              height: 5,
              borderRadius: 999,
              background: c,
              boxShadow:
                entry.kind === "decision" || entry.kind === "thought"
                  ? `0 0 6px ${c}`
                  : "none",
            }}
          />
          <span
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: c,
            }}
          >
            {entry.actor}
          </span>
        </div>
        <div
          style={{
            marginTop: 4,
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: 15,
            lineHeight: 1.35,
            color: "#e4dccb",
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical" as const,
          }}
        >
          {entry.title}
        </div>
      </div>
    </div>
  );
}

function LogEntryRow({
  entry,
  isExpanded,
  onToggle,
}: {
  entry: LogEntry;
  isExpanded: boolean;
  onToggle: () => void;
}): JSX.Element {
  const c = KIND_COLOR[entry.kind];
  const label = KIND_LABEL[entry.kind];
  const time = new Date(entry.ts).toLocaleTimeString("it-IT", {
    hour12: false,
  });
  const longBody = entry.body && entry.body.length > 280;
  const hasJson = entry.json !== undefined;

  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: 8,
        border: `1px solid ${hexToRgba(c, 0.25)}`,
        background: "rgba(8,12,14,0.5)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 6,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            background: c,
          }}
        />
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 10,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: c,
            fontWeight: 600,
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 10,
            color: "#bdb39f",
          }}
        >
          {entry.actor}
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 10,
            color: "#7d7768",
          }}
        >
          {time}
        </span>
      </div>
      <div
        style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 13,
          color: "#e4dccb",
          fontWeight: 500,
          lineHeight: 1.4,
        }}
      >
        {entry.title}
      </div>
      {entry.body && (
        <div
          style={{
            marginTop: 6,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 12,
            color: "#bdb39f",
            lineHeight: 1.5,
            whiteSpace: "pre-wrap",
            ...(longBody && !isExpanded
              ? {
                  display: "-webkit-box",
                  WebkitLineClamp: 6,
                  WebkitBoxOrient: "vertical" as const,
                  overflow: "hidden",
                }
              : {}),
          }}
        >
          {entry.body}
        </div>
      )}
      {(longBody || hasJson) && (
        <div style={{ marginTop: 8, display: "flex", gap: 14 }}>
          {longBody && (
            <button
              type="button"
              onClick={onToggle}
              style={linkBtnStyle}
            >
              {isExpanded ? "↑ riduci" : "↓ mostra tutto"}
            </button>
          )}
          {hasJson && (
            <button
              type="button"
              onClick={onToggle}
              style={linkBtnStyle}
            >
              {isExpanded ? "nascondi json" : "{ } json llm"}
            </button>
          )}
        </div>
      )}
      {hasJson && isExpanded && (
        <pre
          style={{
            marginTop: 10,
            padding: 10,
            fontSize: 10.5,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            color: "#e4dccb",
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(216,206,184,0.12)",
            borderRadius: 6,
            overflowX: "auto",
            lineHeight: 1.3,
          }}
        >
          {JSON.stringify(entry.json, null, 2)}
        </pre>
      )}
    </div>
  );
}

function hexToRgba(hex: string, alpha: number): string {
  // accetta #rrggbb
  if (!hex.startsWith("#") || hex.length !== 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const dropdownStyle: React.CSSProperties = {
  fontFamily: '"Cormorant Garamond", Georgia, serif',
  fontSize: 13,
  padding: "5px 10px",
  borderRadius: 5,
  border: "1px solid rgba(216,206,184,0.14)",
  background: "rgba(20,26,24,0.5)",
  color: "#e4dccb",
  cursor: "pointer",
  outline: "none",
};

const smallIconStyle: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: 5,
  border: "1px solid rgba(216,206,184,0.14)",
  background: "rgba(20,26,24,0.5)",
  color: "#bdb39f",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 14,
  cursor: "pointer",
  padding: 0,
};

const linkBtnStyle: React.CSSProperties = {
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 10,
  color: "#e8c878",
  background: "transparent",
  border: "none",
  cursor: "pointer",
  padding: 0,
  textDecoration: "underline",
  textUnderlineOffset: 2,
};
