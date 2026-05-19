import { useEffect, useRef, useState } from "react";
import { useMission } from "../store/missionStore";
import type { LogEntry, LogEntryKind } from "../agents/types";

const KIND_STYLE: Record<
  LogEntryKind,
  { dot: string; label: string; chip: string; border: string }
> = {
  user: {
    dot: "bg-clay",
    label: "user",
    chip: "text-clay",
    border: "border-clay/30",
  },
  thought: {
    dot: "bg-gold",
    label: "thought",
    chip: "text-gold-bright",
    border: "border-gold/30",
  },
  decision: {
    dot: "bg-terracotta",
    label: "decision",
    chip: "text-clay",
    border: "border-terracotta/40",
  },
  tool_call: {
    dot: "bg-bone",
    label: "tool · call",
    chip: "text-bone",
    border: "border-bone/30",
  },
  tool_result: {
    dot: "bg-sage",
    label: "tool · result",
    chip: "text-sage",
    border: "border-sage/30",
  },
  specialist: {
    dot: "bg-cream",
    label: "specialist",
    chip: "text-cream",
    border: "border-cream/20",
  },
  system: {
    dot: "bg-cream-deep",
    label: "system",
    chip: "text-cream-deep",
    border: "border-cream-deep/20",
  },
  error: {
    dot: "bg-rose",
    label: "error",
    chip: "text-rose-300",
    border: "border-rose/40",
  },
};

interface Props {
  expanded?: boolean;
  onToggleExpand?: () => void;
}

export function AgentLog({
  expanded = false,
  onToggleExpand,
}: Props): JSX.Element {
  const log = useMission((s) => s.log);
  const clearLog = useMission((s) => s.clearLog);
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState<LogEntryKind | "all">("all");
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!autoScroll) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [log, autoScroll]);

  const filtered =
    filter === "all" ? log : log.filter((e) => e.kind === filter);

  return (
    <div
      className={`bg-paper/95 backdrop-blur-sm border border-paper-edge rounded-2xl flex flex-col min-h-0 shadow-glass-sm ${
        expanded ? "h-full" : "flex-1"
      }`}
    >
      <div className="px-4 py-3 border-b border-paper-edge/60 flex justify-between items-center gap-2 flex-wrap">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xs font-light italic text-cream-dim smallcap">
            agent log
          </h2>
          <span className="font-mono text-[10px] text-cream-deep tabular">
            {filtered.length}/{log.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as LogEntryKind | "all")
            }
            aria-label="Filtra log per tipo di evento"
            className="font-mono text-[10px] px-2 py-1 rounded-md bg-ink-deep border border-paper-edge text-cream-dim focus:outline-none focus:border-gold/50"
          >
            <option value="all">tutti</option>
            <option value="decision">decisioni</option>
            <option value="thought">pensieri</option>
            <option value="specialist">specialisti</option>
            <option value="tool_call">tool calls</option>
            <option value="tool_result">tool results</option>
            <option value="error">errori</option>
          </select>
          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            title={autoScroll ? "Pausa auto-scroll" : "Attiva auto-scroll"}
            aria-label={autoScroll ? "Pausa auto-scroll" : "Attiva auto-scroll"}
            aria-pressed={autoScroll}
            className={`font-mono text-[10px] px-2 py-1 rounded-md border ${
              autoScroll
                ? "bg-sage/20 text-sage border-sage/40"
                : "bg-ink-deep text-cream-deep border-paper-edge"
            }`}
          >
            <span aria-hidden="true">↓ auto</span>
          </button>
          <button
            type="button"
            onClick={clearLog}
            title="Pulisci log"
            aria-label="Pulisci log"
            className="font-mono text-[10px] px-2 py-1 rounded-md bg-ink-deep border border-paper-edge text-cream-deep hover:text-cream"
          >
            <span aria-hidden="true">✕</span>
          </button>
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={expanded ? "Riduci log" : "Espandi log"}
              aria-label={expanded ? "Riduci log" : "Espandi log"}
              aria-expanded={expanded}
              className="font-mono text-[10px] px-2 py-1 rounded-md bg-ink-deep border border-paper-edge text-cream-deep hover:text-cream"
            >
              <span aria-hidden="true">{expanded ? "▭" : "⛶"}</span>
            </button>
          )}
        </div>
      </div>

      <div
        ref={scrollerRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Cronologia attività degli agenti"
        className="flex-1 overflow-y-auto log-scroll p-3 space-y-2.5"
        onScroll={(e) => {
          const el = e.currentTarget;
          const atBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight < 12;
          if (!atBottom && autoScroll) setAutoScroll(false);
        }}
      >
        {filtered.length === 0 && (
          <div className="font-display italic text-cream-deep/70 text-sm">
            {log.length === 0
              ? "L'orchestrator attende un obiettivo…"
              : "Nessuna entry con questo filtro."}
          </div>
        )}
        {filtered.map((e) => (
          <LogRow
            key={e.id}
            entry={e}
            isExpanded={!!expandedRows[e.id]}
            onToggle={() =>
              setExpandedRows((m) => ({ ...m, [e.id]: !m[e.id] }))
            }
          />
        ))}
      </div>
    </div>
  );
}

function LogRow({
  entry,
  isExpanded,
  onToggle,
}: {
  entry: LogEntry;
  isExpanded: boolean;
  onToggle: () => void;
}): JSX.Element {
  const style = KIND_STYLE[entry.kind];
  const hasJson = entry.json !== undefined;
  const time = new Date(entry.ts).toLocaleTimeString("it-IT", {
    hour12: false,
  });
  const longBody = entry.body && entry.body.length > 280;

  return (
    <div
      className={`rounded-lg border ${style.border} bg-ink-deep/40 px-3.5 py-2.5 animate-fade-up`}
    >
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
        <span
          className={`font-mono text-[9px] uppercase tracking-wider3 font-semibold ${style.chip}`}
        >
          {style.label}
        </span>
        <span className="font-mono text-[10px] text-cream-dim">
          {entry.actor}
        </span>
        <span className="font-mono text-[10px] text-cream-deep ml-auto tabular">
          {time}
        </span>
      </div>

      <div className="font-mono text-[12.5px] text-cream leading-snug font-medium">
        {entry.title}
      </div>

      {entry.body && (
        <div
          className={`font-mono text-[11.5px] text-cream-dim mt-1.5 whitespace-pre-wrap leading-relaxed ${
            longBody && !isExpanded ? "line-clamp-6" : ""
          }`}
        >
          {entry.body}
        </div>
      )}

      {(longBody || hasJson) && (
        <div className="mt-1.5 flex gap-3">
          {longBody && (
            <button
              type="button"
              onClick={onToggle}
              className="font-mono text-[10px] text-gold-bright hover:text-gold underline-offset-2 hover:underline"
            >
              {isExpanded ? "↑ riduci" : "↓ mostra tutto"}
            </button>
          )}
          {hasJson && (
            <button
              type="button"
              onClick={onToggle}
              className="font-mono text-[10px] text-gold-bright hover:text-gold underline-offset-2 hover:underline"
            >
              {isExpanded ? "nascondi json" : "{ } json llm"}
            </button>
          )}
        </div>
      )}

      {hasJson && isExpanded && (
        <pre className="mt-2 text-[10.5px] text-cream bg-ink-deep border border-paper-edge rounded-md p-2.5 overflow-x-auto leading-tight font-mono">
          {JSON.stringify(entry.json, null, 2)}
        </pre>
      )}
    </div>
  );
}
