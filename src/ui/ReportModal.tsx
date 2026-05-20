import { useEffect, useMemo } from "react";
import { StarrySkyBackdrop } from "./StarrySkyBackdrop";

interface Props {
  report: string;
  objective: string;
  step: number;
  onClose: () => void;
}

/* ──────────────────────────────  markdown render  ─────────────────────── */
type Block =
  | { kind: "h1"; text: string }
  | { kind: "h2"; text: string }
  | { kind: "h3"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "p"; text: string };

function parseMarkdown(src: string): Block[] {
  const out: Block[] = [];
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  let paraBuf: string[] = [];
  let listBuf: string[] | null = null;
  let listKind: "ul" | "ol" | null = null;

  const flushPara = () => {
    if (paraBuf.length === 0) return;
    out.push({ kind: "p", text: paraBuf.join(" ").trim() });
    paraBuf = [];
  };
  const flushList = () => {
    if (listBuf && listKind) {
      out.push({ kind: listKind, items: listBuf });
    }
    listBuf = null;
    listKind = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (line === "") {
      flushPara();
      flushList();
      continue;
    }
    const h1 = /^#\s+(.+)/.exec(line);
    const h2 = /^##\s+(.+)/.exec(line);
    const h3 = /^###\s+(.+)/.exec(line);
    const ul = /^[-*•]\s+(.+)/.exec(line);
    const ol = /^(\d+)[.)]\s+(.+)/.exec(line);
    if (h1) {
      flushPara();
      flushList();
      out.push({ kind: "h1", text: h1[1] ?? "" });
      continue;
    }
    if (h2) {
      flushPara();
      flushList();
      out.push({ kind: "h2", text: h2[1] ?? "" });
      continue;
    }
    if (h3) {
      flushPara();
      flushList();
      out.push({ kind: "h3", text: h3[1] ?? "" });
      continue;
    }
    if (ul) {
      flushPara();
      if (listKind !== "ul") {
        flushList();
        listKind = "ul";
        listBuf = [];
      }
      listBuf!.push(ul[1] ?? "");
      continue;
    }
    if (ol) {
      flushPara();
      if (listKind !== "ol") {
        flushList();
        listKind = "ol";
        listBuf = [];
      }
      listBuf!.push(ol[2] ?? "");
      continue;
    }
    flushList();
    paraBuf.push(line);
  }
  flushPara();
  flushList();
  return out;
}

function renderInline(text: string): JSX.Element[] {
  // bold **x**, italic *x*, code `x`, role names ALL_CAPS uppercase
  const out: JSX.Element[] = [];
  const regex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\b(?:RESEARCHER|WRITER|CODER|CRITIC|ANALYST|DESIGNER|STRATEGIST|ECONOMIST|ENGINEER|LEGAL|ORCHESTRATOR)\b)/g;
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push(<span key={key++}>{text.slice(lastIndex, match.index)}</span>);
    }
    const m = match[0];
    if (m.startsWith("**") && m.endsWith("**")) {
      out.push(
        <strong key={key++} className="text-cream font-semibold">
          {m.slice(2, -2)}
        </strong>,
      );
    } else if (m.startsWith("`") && m.endsWith("`")) {
      out.push(
        <code
          key={key++}
          className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-ink-deep border border-paper-edge text-gold-bright"
        >
          {m.slice(1, -1)}
        </code>,
      );
    } else if (m.startsWith("*") && m.endsWith("*")) {
      out.push(
        <em key={key++} className="italic text-cream-dim">
          {m.slice(1, -1)}
        </em>,
      );
    } else {
      out.push(
        <span
          key={key++}
          className="font-mono text-[12px] font-semibold text-gold-bright tracking-wider"
        >
          {m}
        </span>,
      );
    }
    lastIndex = match.index + m.length;
  }
  if (lastIndex < text.length) {
    out.push(<span key={key++}>{text.slice(lastIndex)}</span>);
  }
  return out;
}

function MarkdownReport({ src }: { src: string }): JSX.Element {
  const blocks = useMemo(() => parseMarkdown(src), [src]);
  return (
    <div className="font-display text-[14.5px] text-cream leading-relaxed space-y-4"
         style={{ fontVariationSettings: '"opsz" 24' }}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h1":
            return (
              <h3
                key={i}
                className="font-display text-2xl font-light text-cream-bright leading-tight mt-2 mb-1"
                style={{ fontVariationSettings: '"opsz" 96, "SOFT" 60' }}
              >
                {renderInline(b.text)}
              </h3>
            );
          case "h2":
            return (
              <h4
                key={i}
                className="font-mono text-[10px] uppercase tracking-wider3 text-gold-bright font-bold pt-3 border-t border-paper-edge/40 mt-4"
              >
                {b.text}
              </h4>
            );
          case "h3":
            return (
              <h5
                key={i}
                className="font-mono text-[11px] uppercase tracking-wider2 text-cream font-bold mt-3 mb-1"
              >
                {renderInline(b.text)}
              </h5>
            );
          case "ul":
            return (
              <ul key={i} className="list-disc list-outside pl-5 space-y-1.5 marker:text-gold/60">
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal list-outside pl-5 space-y-1.5 marker:text-gold/60 marker:font-mono marker:text-sm">
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it)}</li>
                ))}
              </ol>
            );
          case "p":
            return (
              <p key={i} className="text-cream-dim leading-relaxed">
                {renderInline(b.text)}
              </p>
            );
        }
      })}
    </div>
  );
}

export function ReportModal({
  report,
  objective,
  step,
  onClose,
}: Props): JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = () => {
    void navigator.clipboard?.writeText(
      `Obiettivo: ${objective}\n\n${report}`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink-deep/90 backdrop-blur-md flex items-center justify-center p-6 animate-fade-up"
      onClick={onClose}
      role="presentation"
      style={{ overscrollBehavior: "contain" }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="border border-gold/40 rounded-2xl shadow-glass max-w-3xl w-full max-h-[85vh] flex flex-col relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ overscrollBehavior: "contain", background: "#06090a" }}
      >
        {/* ─── starry sky background — fills the dialog ─── */}
        <StarrySkyBackdrop />

        {/* warm top accent line */}
        <div aria-hidden="true" className="h-[3px] relative z-10 bg-gradient-to-r from-gold via-gold-bright to-sage" />

        {/* decorative corner ornaments — piccoli e ancorati ai veri angoli
            così non sovrappongono i bottoni / il footer */}
        <div aria-hidden="true" className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-gold/60 rounded-tr-md pointer-events-none z-20" />
        <div aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-gold/60 rounded-bl-md pointer-events-none z-20" />

        <header className="px-8 pt-7 pb-5 border-b border-paper-edge/40 flex items-start justify-between gap-4 relative z-10">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono text-[9px] uppercase tracking-wider3 text-sage font-bold">
                ✓ missione conclusa
              </span>
              <span className="font-mono text-[10px] text-cream-deep tabular">
                {step} passi
              </span>
            </div>
            <h2 id="report-modal-title" className="font-display text-3xl font-light text-cream leading-none"
                style={{ fontVariationSettings: '"opsz" 144, "SOFT" 100' }}>
              Report <em className="italic font-normal text-gold-bright">finale</em>
            </h2>
            <p className="font-display italic text-cream-dim text-[13px] mt-3 leading-snug max-w-xl"
               style={{ fontVariationSettings: '"opsz" 36' }}>
              «&thinsp;{objective}&thinsp;»
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copy}
              className="hover-pop font-mono text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full bg-ink-deep/70 border border-paper-edge text-cream-dim hover:text-cream backdrop-blur-sm"
              title="Copia report negli appunti"
              aria-label="Copia report negli appunti"
            >
              <span aria-hidden="true">⧉</span> copia
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi report"
              className="font-mono text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full bg-ink-deep/70 border border-paper-edge text-cream-dim hover:text-cream backdrop-blur-sm"
            >
              <span aria-hidden="true">✕</span> chiudi
            </button>
          </div>
        </header>

        <div className="overflow-y-auto log-scroll px-8 py-6 relative z-10">
          <MarkdownReport src={report} />
        </div>

        <footer className="px-8 py-3 border-t border-paper-edge/40 flex items-center justify-between relative z-10">
          <span className="font-mono text-[10px] text-cream-deep">
            <kbd className="px-1.5 py-0.5 rounded bg-ink-deep/70 border border-paper-edge text-cream-dim backdrop-blur-sm">
              esc
            </kbd>{" "}
            per chiudere
          </span>
          <span className="font-mono text-[10px] text-cream-deep italic">
            generato da Gemini · Agent City
          </span>
        </footer>
      </div>
    </div>
  );
}

