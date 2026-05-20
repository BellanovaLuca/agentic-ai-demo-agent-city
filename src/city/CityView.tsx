import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentWalker } from "./AgentWalker";
import {
  findStopByGridDoor,
  findStopById,
  placeStops,
  type BuildingId,
  type PlacedStop,
} from "./cityLayout";
import { CITY_COLORS, Silhouette } from "./citySilhouettes";
import type { PathPoint, SceneApi } from "./types";
import type { OrchestratorStatus, SpecialistRole } from "../agents/types";
import { BUILDINGS, type CityMap } from "./mapConfig";
import {
  HOME_META,
  SPECIALIST_META_BY_ROLE,
  type SpecialistMeta,
} from "../agents/specialistsMeta";

const VIEW_W = 1800;
const VIEW_H = 800;
const BASELINE_Y = 540;
const START_X = 80;
const WALK_SPEED_PX_PER_SEC = 240;

interface Props {
  onReady: (api: SceneApi) => void;
  /** 0.25 | 0.5 | 1 | 2 | 4 — scala la durata di camminata. */
  speed: number;
  /** Mappa logica (per soddisfare il contratto SceneApi). */
  map: CityMap;
}

/**
 * Side-view della città — sostituisce la mappa top-down precedente.
 * L'API esposta tramite `onReady` rimane invariata: `walkTo` riceve una
 * cella della griglia logica (door di un edificio), la mappa sullo stop
 * corrispondente nella side-view e anima l'agente fino a `centerX`.
 */
export function CityView({ onReady, speed, map }: Props): JSX.Element {
  const stops = useMemo(() => placeStops(START_X, BASELINE_Y), []);

  const homeStop = useMemo(() => {
    const s = findStopById(stops, "HOME");
    if (!s) throw new Error("HOME stop missing");
    return s;
  }, [stops]);

  const [agentX, setAgentX] = useState<number>(homeStop.centerX);
  const agentXRef = useRef<number>(homeStop.centerX);
  agentXRef.current = agentX;

  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [currentStopId, setCurrentStopId] = useState<BuildingId>("HOME");

  const [thought, setThought] = useState<string | null>(null);
  const [status, setStatus] = useState<OrchestratorStatus>("idle");
  const [flashingId, setFlashingId] = useState<BuildingId | null>(null);
  const [selectedId, setSelectedId] = useState<BuildingId | null>(null);

  const walkGenRef = useRef(0);
  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed > 0 ? speed : 1;
  }, [speed]);

  // Dimensione del SVG (per calcolare la posizione del popover edificio in px)
  const svgRef = useRef<SVGSVGElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [svgRect, setSvgRect] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const update = (): void => {
      const r = el.getBoundingClientRect();
      setSvgRect({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── ESC chiude la card info ──────────────────────────────────────────
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  // ─── Click fuori dal popover lo chiude ────────────────────────────────
  useEffect(() => {
    if (!selectedId) return;
    const onClick = (e: MouseEvent): void => {
      const t = e.target as Node | null;
      if (!t) return;
      if (cardRef.current && cardRef.current.contains(t)) return;
      setSelectedId(null);
    };
    // Posticipato di un tick così il click che apre la card non la richiude.
    const id = window.setTimeout(() => {
      document.addEventListener("click", onClick);
    }, 0);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("click", onClick);
    };
  }, [selectedId]);

  // ─── Animazione walkTo ────────────────────────────────────────────────
  const animateAgentTo = useCallback(
    (target: PlacedStop): Promise<void> => {
      return new Promise((resolve) => {
        const myGen = ++walkGenRef.current;
        const startX = agentXRef.current;
        const dist = Math.abs(target.centerX - startX);
        if (dist < 0.5) {
          setCurrentStopId(target.id);
          resolve();
          return;
        }
        setFacing(target.centerX >= startX ? 1 : -1);
        setWalking(true);

        const baseDurMs = (dist / WALK_SPEED_PX_PER_SEC) * 1000;
        const dur = Math.max(200, baseDurMs / speedRef.current);
        const t0 = performance.now();

        const tick = (t: number): void => {
          if (walkGenRef.current !== myGen) {
            // animazione interrotta (reset o nuova walkTo)
            resolve();
            return;
          }
          const k = Math.min((t - t0) / dur, 1);
          const ease =
            k < 0.1
              ? k * (k / 0.1)
              : k > 0.9
                ? 1 - (1 - k) * ((1 - k) / 0.1)
                : k;
          const x = startX + (target.centerX - startX) * ease;
          agentXRef.current = x;
          setAgentX(x);
          if (k < 1) {
            requestAnimationFrame(tick);
          } else {
            setWalking(false);
            setCurrentStopId(target.id);
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });
    },
    [],
  );

  // ─── Espone SceneApi al parent ────────────────────────────────────────
  useEffect(() => {
    const api: SceneApi = {
      map,
      walkTo: async (target: PathPoint) => {
        const stop = findStopByGridDoor(stops, target.x, target.y);
        if (!stop) {
          console.warn("[CityView] target sconosciuto", target);
          return;
        }
        await animateAgentTo(stop);
      },
      setThought: (text) => setThought(text),
      setStatus: (s) => setStatus(s),
      flashBuilding: (role: SpecialistRole | "HOME") => {
        setFlashingId(role);
        window.setTimeout(() => {
          setFlashingId((cur) => (cur === role ? null : cur));
        }, 1200);
      },
      getPosition: () => {
        // restituisce la grid door dello stop corrente (compatibilità API)
        const b = BUILDINGS.find((x) => x.id === currentStopId);
        return b ? { x: b.doorX, y: b.doorY } : { x: 0, y: 0 };
      },
      reset: () => {
        walkGenRef.current += 1; // annulla animazioni in corso
        agentXRef.current = homeStop.centerX;
        setAgentX(homeStop.centerX);
        setWalking(false);
        setFacing(1);
        setCurrentStopId("HOME");
        setThought(null);
        setStatus("idle");
        setFlashingId(null);
        setSelectedId(null);
      },
    };
    onReady(api);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeStop = useMemo(
    () => findStopById(stops, currentStopId) ?? homeStop,
    [stops, currentStopId, homeStop],
  );

  /** Edificio "attivo" per la luce delle finestre + raggio dal cielo. */
  const activeSpecialistStop =
    !walking && activeStop.id !== "HOME" ? activeStop : null;

  const selectedStop = selectedId ? findStopById(stops, selectedId) : null;

  return (
    <>
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Agent City: la silhouette notturna della città. L'agente cammina di sede in sede e consulta gli specialisti."
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        background: CITY_COLORS.sky0,
        color: CITY_COLORS.ink,
        fontFamily: '"Cormorant Garamond", Georgia, serif',
      }}
    >
      <defs>
        <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={CITY_COLORS.sky0} />
          <stop offset="55%" stopColor={CITY_COLORS.sky1} />
          <stop offset="100%" stopColor={CITY_COLORS.sky2} />
        </linearGradient>
        <radialGradient id="city-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5e4b8" stopOpacity={0.55} />
          <stop offset="40%" stopColor="#f5e4b8" stopOpacity={0.18} />
          <stop offset="100%" stopColor="#f5e4b8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="city-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1416" />
          <stop offset="100%" stopColor="#05090a" />
        </linearGradient>
        <radialGradient id="city-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f0cb74" stopOpacity={0.55} />
          <stop offset="60%" stopColor="#f0cb74" stopOpacity={0.1} />
          <stop offset="100%" stopColor="#f0cb74" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="city-beam" cx="50%" cy="0%" r="100%">
          <stop offset="0%" stopColor="#f0cb74" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#f0cb74" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* sky band */}
      <rect x={0} y={0} width={VIEW_W} height={BASELINE_Y + 10} fill="url(#city-sky)" />

      {/* stars */}
      <Stars w={VIEW_W} h={420} />

      {/* moon */}
      <Moon cx={VIEW_W - 180} cy={120} r={32} />

      {/* horizon haze */}
      <ellipse cx={VIEW_W / 2} cy={BASELINE_Y} rx={VIEW_W * 0.6} ry={80} fill="#1f2f3e" opacity={0.45} />

      {/* far skyline */}
      <FarSkyline w={VIEW_W} baseY={BASELINE_Y} />

      {/* active beam from sky to the active building */}
      {activeSpecialistStop && (
        <path
          d={`M ${activeSpecialistStop.centerX - 18} ${activeSpecialistStop.topY + 4} L ${activeSpecialistStop.centerX + 18} ${activeSpecialistStop.topY + 4} L ${activeSpecialistStop.centerX + 50} -20 L ${activeSpecialistStop.centerX - 50} -20 Z`}
          fill="url(#city-beam)"
          opacity={0.55}
          style={{ transition: "all .4s ease" }}
        />
      )}

      {/* buildings */}
      {stops.map((s) => {
        const isActive =
          (!walking && s.id === currentStopId && s.id !== "HOME") ||
          flashingId === s.id;
        const isSelected = selectedId === s.id;
        return (
          <g
            key={s.id}
            transform={`translate(${s.leftX}, ${s.topY})`}
            style={{ cursor: "pointer" }}
            role="button"
            tabIndex={0}
            aria-label={`${labelFor(s.id)}: dettagli`}
            aria-pressed={isSelected}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId((cur) => (cur === s.id ? null : s.id));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedId((cur) => (cur === s.id ? null : s.id));
              }
            }}
          >
            {/* hit area */}
            <rect x={0} y={0} width={s.width} height={s.height} fill="transparent" />
            <Silhouette type={s.type} w={s.width} h={s.height} active={isActive} />
          </g>
        );
      })}

      {/* ground */}
      <rect x={0} y={BASELINE_Y} width={VIEW_W} height={VIEW_H - BASELINE_Y} fill="url(#city-ground)" />
      <line
        x1={0}
        y1={BASELINE_Y + 0.5}
        x2={VIEW_W}
        y2={BASELINE_Y + 0.5}
        stroke={CITY_COLORS.streetLine}
        strokeWidth={1}
      />
      <line
        x1={0}
        y1={BASELINE_Y + 26}
        x2={VIEW_W}
        y2={BASELINE_Y + 26}
        stroke={CITY_COLORS.streetLine}
        strokeWidth={0.6}
        strokeDasharray="2 8"
      />

      {/* lampposts between buildings */}
      {stops.slice(0, -1).map((s, i) => {
        const next = stops[i + 1];
        if (!next) return null;
        const lx = (s.leftX + s.width + next.leftX) / 2;
        return <Lamppost key={i} x={lx} baseY={BASELINE_Y} />;
      })}

      {/* building labels (SVG text to keep them inside the scaled SVG) */}
      {stops.map((s) => {
        const isActive =
          (!walking && s.id === currentStopId && s.id !== "HOME") ||
          flashingId === s.id;
        const meta = s.id === "HOME" ? null : SPECIALIST_META_BY_ROLE[s.id];
        const seat = meta ? meta.building : "Casa";
        const role = meta ? meta.label : "";
        return (
          <g key={`lbl-${s.id}`} transform={`translate(${s.centerX}, ${s.topY - 16})`}>
            <text
              x={0}
              y={0}
              textAnchor="middle"
              fontFamily={'"JetBrains Mono", ui-monospace, monospace'}
              fontWeight={500}
              fontSize={11}
              letterSpacing={2.2}
              fill={isActive ? CITY_COLORS.gold : CITY_COLORS.inkDim}
              style={{
                textTransform: "uppercase",
                transition: "fill .35s ease",
              }}
            >
              {seat.toUpperCase()}
            </text>
            {role && (
              <text
                x={0}
                y={16}
                textAnchor="middle"
                fontFamily={'"Cormorant Garamond", Georgia, serif'}
                fontStyle="italic"
                fontWeight={400}
                fontSize={14}
                fill={isActive ? CITY_COLORS.ink : "rgba(189,179,159,0.55)"}
                style={{ transition: "fill .35s ease" }}
              >
                {role}
              </text>
            )}
          </g>
        );
      })}

      {/* agent — warm glow + character */}
      <ellipse
        cx={agentX}
        cy={BASELINE_Y + 20}
        rx={36}
        ry={11}
        fill="url(#city-lamp)"
        opacity={0.65}
        style={{ pointerEvents: "none" }}
      />
      <AgentWalker x={agentX} y={BASELINE_Y + 20} facing={facing} walking={walking} />

      {/* status badge above agent */}
      {status !== "idle" && status !== "walking" && (
        <g
          transform={`translate(${agentX + 22}, ${BASELINE_Y - 24})`}
          style={{ pointerEvents: "none" }}
        >
          <circle r={14} fill="#0e1820" stroke={CITY_COLORS.gold} strokeWidth={1.4} />
          <text x={0} y={5} textAnchor="middle" fontSize={16}>
            {status === "thinking" ? "💭" : status === "talking" ? "💬" : "✅"}
          </text>
        </g>
      )}

      {/* thought bubble — piccola, vicino alla testa dell'agente, clamped
          orizzontalmente per non uscire dallo schermo. */}
      {thought && (() => {
        const BUBBLE_W = 280;
        const BUBBLE_H = 58;
        const margin = 14;
        const idealX = agentX - BUBBLE_W / 2;
        const bubbleX = Math.max(
          margin,
          Math.min(VIEW_W - BUBBLE_W - margin, idealX),
        );
        const bubbleY = BASELINE_Y - 88;
        const tipLocalX = Math.max(
          22,
          Math.min(BUBBLE_W - 22, agentX - bubbleX),
        );
        return (
          <foreignObject
            x={bubbleX}
            y={bubbleY}
            width={BUBBLE_W}
            height={BUBBLE_H + 14}
            style={{ overflow: "visible", pointerEvents: "none" }}
          >
            <div
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontStyle: "italic",
                fontSize: 17,
                lineHeight: 1.3,
                padding: "10px 16px",
                background: "rgba(10,16,18,0.94)",
                border: "1px solid rgba(232,200,120,0.4)",
                borderRadius: 10,
                color: CITY_COLORS.ink,
                position: "relative",
                backdropFilter: "blur(4px)",
                boxShadow: "0 8px 22px rgba(0,0,0,0.6)",
                textAlign: "center",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {thought.length > 80 ? `${thought.slice(0, 78)}…` : thought}
              <div
                style={{
                  position: "absolute",
                  left: tipLocalX - 5,
                  bottom: -6,
                  width: 10,
                  height: 10,
                  background: "rgba(10,16,18,0.94)",
                  borderRight: "1px solid rgba(232,200,120,0.4)",
                  borderBottom: "1px solid rgba(232,200,120,0.4)",
                  transform: "rotate(45deg)",
                }}
              />
            </div>
          </foreignObject>
        );
      })()}

    </svg>

    {/* building info popover — sopra l'edificio, z-index alto */}
    {selectedStop && svgRect.w > 0 && (
      <BuildingInfoPopover
        stop={selectedStop}
        svgRect={svgRect}
        cardRef={cardRef}
        onClose={() => setSelectedId(null)}
      />
    )}
    </>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────

function Stars({ w, h }: { w: number; h: number }): JSX.Element {
  const stars = useMemo(() => {
    const out: Array<{ x: number; y: number; r: number; o: number }> = [];
    let seed = 9;
    const rnd = (): number => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i < 120; i++) {
      out.push({
        x: rnd() * w,
        y: rnd() * h + 20,
        r: rnd() * 0.9 + 0.25,
        o: rnd() * 0.4 + 0.15,
      });
    }
    return out;
  }, [w, h]);
  return (
    <g>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e4dccb" opacity={s.o} />
      ))}
    </g>
  );
}

function Moon({ cx, cy, r }: { cx: number; cy: number; r: number }): JSX.Element {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r * 3.5} fill="url(#city-moon-glow)" />
      <circle cx={cx} cy={cy} r={r} fill="#f0e2bf" opacity={0.85} />
      <circle cx={cx - 8} cy={cy - 6} r={2.5} fill="#cfc3a3" opacity={0.5} />
      <circle cx={cx + 6} cy={cy + 8} r={3.5} fill="#cfc3a3" opacity={0.5} />
      <circle cx={cx - 4} cy={cy + 12} r={1.8} fill="#cfc3a3" opacity={0.5} />
    </g>
  );
}


function FarSkyline({ baseY, w }: { baseY: number; w: number }): JSX.Element {
  const path = useMemo(() => {
    const seg = 14;
    let p = `M 0 ${baseY} `;
    let seed = 5;
    const rnd = (): number => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i <= seg; i++) {
      const x = (w / seg) * i;
      const y = baseY - 30 - rnd() * 60;
      p += `L ${x} ${y} L ${x + w / seg / 2} ${y - rnd() * 15} `;
    }
    p += `L ${w} ${baseY} Z`;
    return p;
  }, [w, baseY]);
  return <path d={path} fill="#0e1820" opacity={0.85} />;
}

function Lamppost({ x, baseY }: { x: number; baseY: number }): JSX.Element {
  const top = baseY - 70;
  return (
    <g>
      <circle cx={x} cy={top} r={22} fill="url(#city-lamp)" />
      <rect x={x - 0.7} y={top + 3} width={1.4} height={baseY - top - 3} fill="#0a0e12" />
      <rect x={x - 3} y={baseY - 3} width={6} height={3} fill="#0a0e12" />
      <ellipse cx={x} cy={top + 1} rx={4} ry={3.5} fill="#f0cb74" opacity={0.9} />
      <ellipse cx={x} cy={top + 1} rx={6} ry={5} fill="none" stroke="rgba(240,203,116,0.3)" strokeWidth={0.5} />
      <rect x={x - 1.4} y={top - 2} width={2.8} height={2} fill="#0a0e12" />
    </g>
  );
}

function labelFor(id: BuildingId): string {
  if (id === "HOME") return HOME_META.label;
  const meta = SPECIALIST_META_BY_ROLE[id];
  return `${meta.label} · ${meta.building}`;
}

interface PopoverProps {
  stop: PlacedStop;
  svgRect: { w: number; h: number };
  cardRef: React.RefObject<HTMLDivElement>;
  onClose: () => void;
}

const CARD_W = 420;
const CARD_MARGIN = 16;
const CARD_GAP = 14;

function BuildingInfoPopover({
  stop,
  svgRect,
  cardRef,
  onClose,
}: PopoverProps): JSX.Element | null {
  const id = stop.id;
  const meta: SpecialistMeta | typeof HOME_META =
    id === "HOME" ? HOME_META : SPECIALIST_META_BY_ROLE[id];
  if (!meta) return null;
  const isHome = id === "HOME";
  const hasTool = !isHome && "tool" in meta && meta.tool && meta.tool !== "—";

  // posizioni dell'edificio nel sistema pixel del SVG renderizzato
  const screenCx = (stop.centerX / VIEW_W) * svgRect.w;
  const buildingTop = (stop.topY / VIEW_H) * svgRect.h;
  const buildingBase = (stop.baseY / VIEW_H) * svgRect.h;

  // posiziona la card sopra l'edificio se c'è spazio (servono almeno 200px sopra + chrome),
  // altrimenti sotto.
  const above = buildingTop > 220;
  const cardLeft = Math.max(
    CARD_MARGIN,
    Math.min(svgRect.w - CARD_W - CARD_MARGIN, screenCx - CARD_W / 2),
  );
  const tipX = screenCx - cardLeft;

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`Scheda ${meta.label}`}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: "absolute",
        left: cardLeft,
        ...(above
          ? { top: buildingTop - CARD_GAP, transform: "translateY(-100%)" }
          : { top: buildingBase + CARD_GAP }),
        width: CARD_W,
        zIndex: 60,
        background: "rgba(14,20,22,0.98)",
        border: "1px solid rgba(232,200,120,0.5)",
        borderRadius: 14,
        padding: "20px 22px 22px",
        color: CITY_COLORS.ink,
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        boxShadow: "0 24px 56px -12px rgba(0,0,0,0.85)",
        backdropFilter: "blur(8px)",
        animation: "city-pop-in 200ms cubic-bezier(.2,.7,.3,1)",
      }}
    >
      {/* tail triangolare che punta all'edificio */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: tipX - 8,
          ...(above ? { bottom: -8 } : { top: -8 }),
          width: 16,
          height: 16,
          background: "rgba(14,20,22,0.98)",
          borderRight: "1px solid rgba(232,200,120,0.5)",
          borderBottom: above ? "1px solid rgba(232,200,120,0.5)" : "none",
          borderTop: above ? "none" : "1px solid rgba(232,200,120,0.5)",
          borderLeft: above ? "none" : "1px solid rgba(232,200,120,0.5)",
          transform: above ? "rotate(45deg)" : "rotate(-135deg)",
          transformOrigin: "center",
        }}
      />
      {/* top accent line */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          borderTopLeftRadius: 14,
          borderTopRightRadius: 14,
          background: "linear-gradient(to right, #d4a574, #f3c577, #87c982)",
        }}
      />

      <button
        type="button"
        onClick={onClose}
        aria-label="Chiudi scheda"
        style={{
          position: "absolute",
          top: 12,
          right: 14,
          background: "transparent",
          border: "1px solid rgba(216,206,184,0.18)",
          borderRadius: 5,
          color: CITY_COLORS.inkSoft,
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 13,
          cursor: "pointer",
          padding: "4px 8px",
          lineHeight: 1,
        }}
      >
        ✕
      </button>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <span style={{ fontSize: 36, lineHeight: 1 }} aria-hidden="true">
          {meta.emoji}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: CITY_COLORS.gold,
              marginBottom: 4,
              fontWeight: 600,
            }}
          >
            {isHome ? "Casa" : meta.label}
          </div>
          <div
            style={{
              fontStyle: "italic",
              fontSize: 22,
              color: CITY_COLORS.ink,
              lineHeight: 1.2,
            }}
          >
            {meta.building}
          </div>
          {hasTool && (
            <code
              style={{
                display: "inline-block",
                marginTop: 10,
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 12,
                padding: "3px 10px",
                border: "1px solid rgba(232,200,120,0.4)",
                background: "rgba(232,200,120,0.08)",
                color: CITY_COLORS.gold,
                borderRadius: 5,
                fontWeight: 500,
              }}
            >
              {"tool" in meta ? meta.tool : ""}
            </code>
          )}
        </div>
      </div>

      <p
        style={{
          marginTop: 14,
          marginBottom: 0,
          fontSize: 15,
          lineHeight: 1.55,
          color: "#d4cab2",
          fontFamily: '"Cormorant Garamond", Georgia, serif',
        }}
      >
        {meta.description}
      </p>

      <style>{`
        @keyframes city-pop-in {
          from { opacity: 0; transform: ${above ? "translateY(-90%)" : "translateY(-8px)"}; }
          to   { opacity: 1; transform: ${above ? "translateY(-100%)" : "translateY(0)"}; }
        }
      `}</style>
    </div>
  );
}
