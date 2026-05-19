import { useEffect, useMemo, useRef, useState } from "react";
import {
  BUILDINGS,
  GRID_H,
  GRID_W,
  TILE,
  buildCityMap,
  type BuildingDef,
} from "./mapConfig";
import { createPathfinder, findPath } from "./pathfinding";
import type { SceneApi, PathPoint } from "./types";
import type { OrchestratorStatus, SpecialistRole } from "../agents/types";
import { renderBuilding } from "./buildings";
import {
  HOME_META,
  SPECIALIST_META_BY_ROLE,
  type SpecialistMeta,
} from "../agents/specialistsMeta";

type BuildingId = SpecialistRole | "HOME";

// SVG dimensions. Logical grid 30x20 → viewBox 1200x800 (40px/tile).
const T = 40;
const VBW = GRID_W * T;
const VBH = GRID_H * T;

const HOME_DOOR = { x: 2, y: 5 };

interface Props {
  onReady: (api: SceneApi) => void;
  speed: 0.25 | 0.5 | 1 | 2 | 4;
}

export function CityView({ onReady, speed }: Props): JSX.Element {
  const mapData = useMemo(() => buildCityMap(), []);
  const pathfinderRef = useRef(createPathfinder(mapData));
  const [pos, setPos] = useState<PathPoint>(HOME_DOOR);
  const posRef = useRef<PathPoint>(HOME_DOOR);
  const [thought, setThought] = useState<string | null>(null);
  const [status, setStatus] = useState<OrchestratorStatus>("idle");
  const [pathPoints, setPathPoints] = useState<PathPoint[] | null>(null);
  const [flashing, setFlashing] = useState<string | null>(null);
  const agentRef = useRef<SVGGElement | null>(null);
  /** Incrementato ad ogni reset: i loop di walk in corso lo confrontano per bailare. */
  const walkGenRef = useRef(0);
  /** Building correntemente selezionato per la card di info. */
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);

  // Esc chiude la card
  useEffect(() => {
    if (!selectedBuilding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedBuilding(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedBuilding]);

  // Step duration in ms — adjusted live via prop changes (no remount).
  const stepMsRef = useRef(220);
  useEffect(() => {
    stepMsRef.current = Math.max(40, Math.round(220 / speed));
  }, [speed]);

  // Build api once and pass to parent on mount. The api closes over stable
  // refs / setters, so a single instance is fine for the component lifetime.
  useEffect(() => {
    const api: SceneApi = {
      map: mapData,
      walkTo: async (target: PathPoint) => {
        const myGen = walkGenRef.current;
        const path = await findPath(
          pathfinderRef.current,
          posRef.current,
          target,
        );
        if (!path || path.length === 0) {
          console.warn("[CityView] nessun path", {
            from: posRef.current,
            target,
          });
          return;
        }
        if (walkGenRef.current !== myGen) return; // reset arrived during pathfinding
        setPathPoints(path);
        for (let i = 1; i < path.length; i++) {
          if (walkGenRef.current !== myGen) return; // reset arrived mid-walk
          const next = path[i];
          if (!next) continue;
          posRef.current = next;
          setPos(next);
          await new Promise((r) => setTimeout(r, stepMsRef.current));
        }
        setTimeout(() => {
          if (walkGenRef.current === myGen) setPathPoints(null);
        }, 700);
      },
      setThought: (text: string | null) => setThought(text),
      setStatus: (s: OrchestratorStatus) => setStatus(s),
      flashBuilding: (role: SpecialistRole | "HOME") => {
        setFlashing(role);
        setTimeout(() => setFlashing(null), 1200);
      },
      getPosition: () => ({ ...posRef.current }),
      reset: () => {
        walkGenRef.current += 1;
        posRef.current = { ...HOME_DOOR };
        setPos({ ...HOME_DOOR });
        setThought(null);
        setStatus("idle");
        setPathPoints(null);
        setFlashing(null);
        setSelectedBuilding(null);
      },
    };
    onReady(api);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ────────────────────── derived screen positions ──────────────────────
  const agentPx = pos.x * T + T / 2;
  const agentPy = pos.y * T + T / 2;
  const pathD = useMemo(() => {
    if (!pathPoints || pathPoints.length < 2) return "";
    return pathPoints
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${p.x * T + T / 2} ${p.y * T + T / 2}`,
      )
      .join(" ");
  }, [pathPoints]);

  // ────────────────────── decorations: trees & lamps ───────────────────
  const trees = useMemo(() => seededTrees(mapData.tiles), [mapData.tiles]);
  const lamps = useMemo(
    () => [
      { tx: 0, ty: 10 },
      { tx: 5, ty: 10 },
      { tx: 10, ty: 11 },
      { tx: 20, ty: 11 },
      { tx: 25, ty: 10 },
      { tx: 29, ty: 10 },
    ],
    [],
  );

  return (
    <div className="relative w-full h-full overflow-hidden">
      <svg
        viewBox={`-30 -70 ${VBW + 60} ${VBH + 140}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Mappa di Agent City: l'Orchestrator si muove tra biblioteca, studio, laboratorio, tribunale, osservatorio, atelier, cittadella, borsa, officina e notaio per consultare gli specialisti."
        className="w-full h-full block"
        style={{ background: "#7a9d5e" }}
        onClick={() => setSelectedBuilding(null)}
      >
        <defs>
          {/* sky gradient — evening warm to deeper */}
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d1c2c" />
            <stop offset="55%" stopColor="#2b2438" />
            <stop offset="100%" stopColor="#3a3340" />
          </linearGradient>
          {/* ground gradient — warm grass with subtle north-south falloff */}
          <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#88a96b" />
            <stop offset="100%" stopColor="#7a9d5e" />
          </linearGradient>
          <linearGradient id="roadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d8b785" />
            <stop offset="100%" stopColor="#c69a66" />
          </linearGradient>
          <linearGradient id="plazaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ead6ad" />
            <stop offset="100%" stopColor="#d8c192" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe5a8" stopOpacity={0.85} />
            <stop offset="100%" stopColor="#ffe5a8" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="domeHi" cx="35%" cy="30%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="agentGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#fde68a" stopOpacity={0} />
          </radialGradient>
          {/* fountain water sheen — bright at top-left, darker bottom-right */}
          <radialGradient id="fountainSheen" cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.45} />
            <stop offset="45%" stopColor="#a0d8ee" stopOpacity={0.15} />
            <stop offset="100%" stopColor="#2e6d8a" stopOpacity={0.25} />
          </radialGradient>
          {/* periphery vignette so the surrounding countryside fades to shadow */}
          <radialGradient
            id="countrysideShade"
            gradientUnits="userSpaceOnUse"
            cx={VBW / 2}
            cy={VBH / 2}
            r={Math.max(VBW, VBH) * 1.2}
          >
            <stop offset="0%" stopColor="#000000" stopOpacity={0} />
            <stop offset="35%" stopColor="#000000" stopOpacity={0} />
            <stop offset="100%" stopColor="#1a1f15" stopOpacity={0.7} />
          </radialGradient>
          <filter id="softShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
            <feOffset dx="2" dy="4" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.45" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="treeShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
            <feOffset dx="1.5" dy="2.5" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.4" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern
            id="cobblestone"
            x="0"
            y="0"
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <rect width="14" height="14" fill="transparent" />
            <circle cx="3" cy="3" r="1" fill="#b89766" opacity="0.4" />
            <circle cx="10" cy="7" r="1" fill="#b89766" opacity="0.35" />
            <circle cx="5" cy="11" r="1" fill="#b89766" opacity="0.3" />
          </pattern>
          <pattern
            id="grassDots"
            x="0"
            y="0"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <rect width="22" height="22" fill="transparent" />
            <circle cx="4" cy="6" r="0.8" fill="#5b7e44" opacity="0.45" />
            <circle cx="17" cy="13" r="0.8" fill="#5b7e44" opacity="0.4" />
            <circle cx="11" cy="19" r="0.7" fill="#5b7e44" opacity="0.5" />
          </pattern>
        </defs>

        {/* SURROUNDING COUNTRYSIDE — huge, fills letterboxed area */}
        <rect
          x={-3000}
          y={-3000}
          width={9000}
          height={9000}
          fill="url(#grassGrad)"
        />
        <rect
          x={-3000}
          y={-3000}
          width={9000}
          height={9000}
          fill="url(#grassDots)"
        />
        {/* radial vignette darkens the periphery, draws eye toward city */}
        <rect
          x={-3000}
          y={-3000}
          width={9000}
          height={9000}
          fill="url(#countrysideShade)"
        />

        {/* CITY GROUND — slightly different lighter grass for the grid area */}
        <rect
          x={-30}
          y={-30}
          width={VBW + 60}
          height={VBH + 60}
          fill="#90b275"
          rx={8}
        />
        <rect
          x={-30}
          y={-30}
          width={VBW + 60}
          height={VBH + 60}
          fill="url(#grassDots)"
          rx={8}
        />

        {/* ROADS (per-tile rects with road colour where TILE.ROAD) */}
        <g>{renderTilesOfType(mapData.tiles, TILE.ROAD, "url(#roadGrad)")}</g>

        {/* PLAZA */}
        <g>
          {renderTilesOfType(mapData.tiles, TILE.PLAZA, "url(#plazaGrad)")}
          {/* cobblestone texture overlay over plaza tiles */}
          {renderTilesOfType(
            mapData.tiles,
            TILE.PLAZA,
            "url(#cobblestone)",
            0.85,
          )}
          {/* central medallion (concentric stone rings around fountain) */}
          <g>
            <circle
              cx={15 * T}
              cy={9 * T + T / 2}
              r={110}
              fill="none"
              stroke="#b89766"
              strokeWidth={1.2}
              opacity={0.55}
            />
            <circle
              cx={15 * T}
              cy={9 * T + T / 2}
              r={92}
              fill="none"
              stroke="#b89766"
              strokeWidth={0.9}
              opacity={0.45}
            />
            <circle
              cx={15 * T}
              cy={9 * T + T / 2}
              r={76}
              fill="none"
              stroke="#b89766"
              strokeWidth={0.7}
              opacity={0.4}
            />
            {/* 8 radial petali per la piazza */}
            {Array.from({ length: 8 }).map((_, i) => {
              const ang = (i / 8) * Math.PI * 2;
              const x1 = 15 * T + Math.cos(ang) * 76;
              const y1 = 9 * T + T / 2 + Math.sin(ang) * 76;
              const x2 = 15 * T + Math.cos(ang) * 110;
              const y2 = 9 * T + T / 2 + Math.sin(ang) * 110;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#b89766"
                  strokeWidth={0.7}
                  opacity={0.35}
                />
              );
            })}
          </g>
        </g>

        {/* Road dashed centre line on the road row (y=10) */}
        <g fill="#a87f48" opacity={0.7}>
          {Array.from({ length: GRID_W }).map((_, x) =>
            mapData.tiles[10]?.[x] === TILE.ROAD ? (
              <rect
                key={`dash-${x}`}
                x={x * T + 14}
                y={10 * T + T / 2 - 1.5}
                width={12}
                height={3}
                rx={1.5}
              />
            ) : null,
          )}
        </g>

        {/* TREES (under buildings depth-wise) */}
        <g filter="url(#treeShadow)">
          {trees.map((t, i) => (
            <Tree key={i} px={t.x * T + T / 2 + t.jx} py={t.y * T + T / 2 + t.jy} variant={t.v} />
          ))}
        </g>

        {/* BUILDINGS with cast shadow + content */}
        <g>
          {BUILDINGS.map((b) => (
            <BuildingGroup
              key={b.id}
              b={b}
              flashing={flashing === b.id}
              selected={selectedBuilding === b.id}
              onSelect={() => setSelectedBuilding(b.id)}
            />
          ))}
        </g>

        {/* FOUNTAIN — centered on the map (x=15), in the plaza row.
            Top-down tiered fountain: outer stone basin, water ring, inner
            pedestal, animated jets and ripples. */}
        <Fountain cx={15 * T} cy={9 * T + T / 2} />

        {/* LAMPPOSTS */}
        <g>
          {lamps.map((l, i) => (
            <Lamp key={i} cx={l.tx * T + T / 2} cy={l.ty * T + T / 2} />
          ))}
        </g>

        {/* BUILDING SIGNS — SVG text labels above/below each building */}
        <g>
          {BUILDINGS.map((b) => (
            <BuildingSign key={`s-${b.id}`} b={b} flashing={flashing === b.id} />
          ))}
        </g>

        {/* PATH overlay */}
        {pathD && (
          <g>
            <path
              d={pathD}
              fill="none"
              stroke="rgba(0,0,0,0.45)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="#f3c577"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6 5"
              opacity={0.95}
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="-22"
                dur="0.7s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        )}

        {/* AGENT — large pin character, very visible */}
        <g
          ref={agentRef}
          style={{
            transform: `translate(${agentPx}px, ${agentPy}px)`,
            transition: `transform ${stepMsRef.current}ms cubic-bezier(0.4, 0.0, 0.2, 1)`,
          }}
        >
          {/* outer halo (soft amber glow) */}
          <circle r={64} fill="url(#agentGlow)" />
          {/* pulsing ring */}
          <circle
            r={32}
            fill="none"
            stroke="#f3c577"
            strokeWidth={2}
            opacity={0.7}
          >
            <animate
              attributeName="r"
              values="28;42;28"
              dur="2.2s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0.7;0.0;0.7"
              dur="2.2s"
              repeatCount="indefinite"
            />
          </circle>
          {/* ground shadow */}
          <ellipse cy={32} rx={26} ry={8} fill="rgba(0,0,0,0.6)" />
          {/* pin teardrop — semicircle top + triangular tip pointing down */}
          <path
            d="M 0,32 L -22,4 A 22 22 0 0 1 22,4 Z"
            fill="#f3c577"
            stroke="#2a1f17"
            strokeWidth={3}
            className={
              status === "thinking" || status === "talking"
                ? "animate-pulse-soft"
                : ""
            }
          />
          {/* inner medallion sits on the round top of the pin */}
          <circle cy={-6} r={14} fill="#2a1f17" />
          <circle cy={-6} r={9} fill="#f4ead5" />
          {/* tiny gold dot inside */}
          <circle cy={-6} r={3.5} fill="#d4a574" />
          {/* status badge floating above-right */}
          {status !== "idle" && status !== "walking" && (
            <g>
              <circle
                cx={28}
                cy={-30}
                r={18}
                fill="#161826"
                stroke="#f3c577"
                strokeWidth={2}
              />
              <text
                x={28}
                y={-22}
                textAnchor="middle"
                fontSize={22}
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {status === "thinking" ? "💭" : status === "talking" ? "💬" : "✅"}
              </text>
            </g>
          )}
        </g>

        {/* BUILDING INFO CARD — appare al click di un edificio */}
        {selectedBuilding && (
          <BuildingInfoOverlay
            buildingId={selectedBuilding}
            onClose={() => setSelectedBuilding(null)}
          />
        )}

        {/* THOUGHT BUBBLE — sized in viewBox units so it stays legible at any zoom */}
        {thought && (
          <foreignObject
            x={agentPx - 180}
            y={agentPy - 150}
            width={360}
            height={110}
            style={{ overflow: "visible", pointerEvents: "none" }}
          >
            <div
              className="bg-cream text-ink rounded-2xl border-[3px] border-ink-deep shadow-glass-sm relative animate-fade-up"
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: "20px",
                lineHeight: "1.35",
                fontWeight: 500,
                padding: "14px 18px",
              }}
            >
              {thought.length > 140 ? `${thought.slice(0, 138)}…` : thought}
              <div
                className="absolute left-1/2 -bottom-[10px] -translate-x-1/2 bg-cream border-r-[3px] border-b-[3px] border-ink-deep rotate-45"
                style={{ width: 18, height: 18, marginLeft: -9 }}
              />
            </div>
          </foreignObject>
        )}
      </svg>

      {/* paper grain + vignette overlay — pure CSS, on top of SVG */}
      <div className="grain absolute inset-0 pointer-events-none" />
      <div className="vignette absolute inset-0 pointer-events-none" />
    </div>
  );
}

// ─────────────────────────────────  helpers  ──────────────────────────────

function renderTilesOfType(
  tiles: number[][],
  type: number,
  fill: string,
  opacity = 1,
): JSX.Element[] {
  const out: JSX.Element[] = [];
  for (let y = 0; y < tiles.length; y++) {
    const row = tiles[y];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== type) continue;
      out.push(
        <rect
          key={`${type}-${x}-${y}`}
          x={x * T}
          y={y * T}
          width={T}
          height={T}
          fill={fill}
          opacity={opacity}
        />,
      );
    }
  }
  return out;
}

function BuildingGroup({
  b,
  flashing,
  selected,
  onSelect,
}: {
  b: BuildingDef;
  flashing: boolean;
  selected: boolean;
  onSelect: () => void;
}): JSX.Element {
  const label =
    b.id === "HOME"
      ? "Casa dell'Orchestrator"
      : `${b.label}: dettagli specialista`;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{
        cursor: "pointer",
        outline: "none",
        filter: flashing
          ? "drop-shadow(0 0 6px #fde68a) drop-shadow(0 0 14px rgba(253,230,138,0.7))"
          : selected
            ? "drop-shadow(0 0 4px #f3c577) drop-shadow(2px 4px 10px rgba(0,0,0,0.45))"
            : "drop-shadow(2px 4px 8px rgba(0,0,0,0.45))",
        transition: "filter 280ms ease",
      }}
    >
      {renderBuilding(b, T)}
      {/* hit area: rect trasparente leggermente più grande del building,
          rende il click semplice anche se l'edificio ha forme irregolari */}
      <rect
        x={b.x * T - 4}
        y={b.y * T - 4}
        width={b.w * T + 8}
        height={b.h * T + 8}
        fill="transparent"
        pointerEvents="all"
      />
    </g>
  );
}

function BuildingSign({
  b,
  flashing,
}: {
  b: BuildingDef;
  flashing: boolean;
}): JSX.Element {
  const cx = b.x * T + (b.w * T) / 2;
  const isTopRow = b.y < GRID_H / 2;
  const label = b.label.toUpperCase();

  // Vertical card: emoji row on top, name row below. No more emoji/text overlap.
  const charW = 11.5;
  const padX = 14;
  const labelTextW = Math.ceil(label.length * charW);
  const w = Math.max(120, padX * 2 + labelTextW);
  const h = 56; // taller to stack emoji + name vertically
  const labelY = isTopRow ? b.y * T - h / 2 - 10 : (b.y + b.h) * T + h / 2 + 16;
  const left = cx - w / 2;
  const top = labelY - h / 2;

  return (
    <g
      style={{
        transform: flashing ? "translateY(-4px)" : "translateY(0)",
        transition: "transform 280ms cubic-bezier(0.16, 1, 0.3, 1)",
        filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.55))",
      }}
    >
      {/* card body */}
      <rect
        x={left}
        y={top}
        width={w}
        height={h}
        rx={12}
        fill="#161826"
        stroke={flashing ? "#f3c577" : "#d4a574"}
        strokeWidth={flashing ? 2.4 : 1.8}
        opacity={0.98}
      />
      {/* inset accent */}
      <rect
        x={left + 4}
        y={top + 4}
        width={w - 8}
        height={h - 8}
        rx={8}
        fill="none"
        stroke="#d4a574"
        strokeWidth={0.7}
        opacity={0.4}
      />
      {/* horizontal divider between emoji and name */}
      <line
        x1={left + 14}
        y1={top + 30}
        x2={left + w - 14}
        y2={top + 30}
        stroke="#d4a574"
        strokeWidth={0.7}
        opacity={0.35}
      />
      {/* emoji on top */}
      <text
        x={cx}
        y={top + 23}
        textAnchor="middle"
        fontSize={22}
        style={{ pointerEvents: "none" }}
      >
        {b.emoji}
      </text>
      {/* name below */}
      <text
        x={cx}
        y={top + 47}
        textAnchor="middle"
        fontSize={15}
        fontFamily="'JetBrains Mono', monospace"
        fontWeight={700}
        letterSpacing="0.18em"
        fill="#f4ead5"
        style={{ pointerEvents: "none" }}
      >
        {label}
      </text>
    </g>
  );
}

function Tree({
  px,
  py,
  variant,
}: {
  px: number;
  py: number;
  variant: "round" | "tall";
}): JSX.Element {
  if (variant === "tall") {
    return (
      <g transform={`translate(${px} ${py})`}>
        <circle cx={0} cy={-2} r={11} fill="#4a7a3e" />
        <circle cx={-4} cy={-5} r={8} fill="#5b8d4e" />
        <circle cx={4} cy={-5} r={8} fill="#5b8d4e" />
        <circle cx={0} cy={-10} r={7} fill="#6fa15f" />
        <circle cx={-2} cy={-12} r={2.5} fill="#8ec474" opacity={0.85} />
      </g>
    );
  }
  return (
    <g transform={`translate(${px} ${py})`}>
      <circle cx={0} cy={0} r={13} fill="#4a7a3e" />
      <circle cx={-5} cy={-4} r={8} fill="#5b8d4e" />
      <circle cx={5} cy={-4} r={8} fill="#5b8d4e" />
      <circle cx={-2} cy={-7} r={5} fill="#6fa15f" />
      <circle cx={-3} cy={-8} r={2} fill="#8ec474" opacity={0.85} />
    </g>
  );
}

/* ─────────────────────────  Fountain (centered)  ────────────────────────── */
function Fountain({ cx, cy }: { cx: number; cy: number }): JSX.Element {
  return (
    <g transform={`translate(${cx} ${cy})`} aria-hidden="true">
      {/* ground shadow */}
      <ellipse cx={2} cy={6} rx={68} ry={20} fill="rgba(38,24,14,0.42)" />

      {/* outer stone basin */}
      <circle r={62} fill="#c8b89a" stroke="#3a2f1e" strokeWidth={2.4} />
      <circle r={62} fill="url(#cobblestone)" opacity={0.45} />
      {/* outer basin rim highlight (top half) */}
      <path
        d="M -58 -8 A 58 58 0 0 1 58 -8"
        fill="none"
        stroke="#e5d5b3"
        strokeWidth={1.6}
        opacity={0.6}
      />

      {/* water ring */}
      <circle
        r={50}
        fill="#5fb4dc"
        stroke="#2e6d8a"
        strokeWidth={1.6}
      />
      <circle r={50} fill="url(#fountainSheen)" />

      {/* inner pedestal (stone) */}
      <circle r={26} fill="#c8b89a" stroke="#3a2f1e" strokeWidth={1.8} />
      <circle r={26} fill="url(#cobblestone)" opacity={0.45} />

      {/* inner water cup */}
      <circle r={20} fill="#5fb4dc" stroke="#2e6d8a" strokeWidth={1.2} />
      <circle r={20} fill="url(#fountainSheen)" />

      {/* central spout column */}
      <circle r={9} fill="#a89270" stroke="#3a2f1e" strokeWidth={1.4} />
      <circle cy={-1} r={5.5} fill="#d4c2a3" />
      <circle cy={-1.5} r={2} fill="#f4ead5" opacity={0.85} />

      {/* water jets — 4 spouting upward, mid offset for liveliness */}
      <g
        stroke="#bce3f3"
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
        opacity={0.92}
      >
        <line x1={0} y1={-6} x2={0} y2={-30}>
          <animate
            attributeName="y2"
            values="-22;-32;-22"
            dur="1.4s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.95;0.55;0.95"
            dur="1.4s"
            repeatCount="indefinite"
          />
        </line>
        <line x1={-4} y1={-5} x2={-14} y2={-22}>
          <animate
            attributeName="y2"
            values="-18;-24;-18"
            dur="1.6s"
            begin="0.2s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.9;0.5;0.9"
            dur="1.6s"
            begin="0.2s"
            repeatCount="indefinite"
          />
        </line>
        <line x1={4} y1={-5} x2={14} y2={-22}>
          <animate
            attributeName="y2"
            values="-18;-24;-18"
            dur="1.55s"
            begin="0.35s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.9;0.5;0.9"
            dur="1.55s"
            begin="0.35s"
            repeatCount="indefinite"
          />
        </line>
      </g>

      {/* falling water droplets */}
      <g fill="#bce3f3" opacity={0.85}>
        <circle cx={-12} cy={-15} r={1.6}>
          <animate
            attributeName="cy"
            values="-18;-2;6"
            dur="1.4s"
            begin="0.1s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.9;0.7;0"
            dur="1.4s"
            begin="0.1s"
            repeatCount="indefinite"
          />
        </circle>
        <circle cx={12} cy={-15} r={1.4}>
          <animate
            attributeName="cy"
            values="-18;-2;6"
            dur="1.55s"
            begin="0.6s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.9;0.7;0"
            dur="1.55s"
            begin="0.6s"
            repeatCount="indefinite"
          />
        </circle>
        <circle cx={0} cy={-22} r={1.8}>
          <animate
            attributeName="cy"
            values="-26;-8;8"
            dur="1.2s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.95;0.6;0"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </circle>
      </g>

      {/* ripples spreading in the outer water ring */}
      <g fill="none" stroke="#ffffff" strokeWidth={1.2} opacity={0.7}>
        <circle r={16}>
          <animate
            attributeName="r"
            values="12;46;12"
            dur="2.6s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.75;0;0.75"
            dur="2.6s"
            repeatCount="indefinite"
          />
        </circle>
        <circle r={16}>
          <animate
            attributeName="r"
            values="20;48;20"
            dur="2.6s"
            begin="0.9s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.55;0;0.55"
            dur="2.6s"
            begin="0.9s"
            repeatCount="indefinite"
          />
        </circle>
      </g>
    </g>
  );
}

function Lamp({ cx, cy }: { cx: number; cy: number }): JSX.Element {
  return (
    <g>
      <ellipse cx={cx + 1} cy={cy + 4} rx={6} ry={2.5} fill="rgba(0,0,0,0.4)" />
      <line
        x1={cx}
        y1={cy - 16}
        x2={cx}
        y2={cy + 2}
        stroke="#2a221a"
        strokeWidth={1.4}
      />
      <line
        x1={cx}
        y1={cy - 16}
        x2={cx + 6}
        y2={cy - 16}
        stroke="#2a221a"
        strokeWidth={1.4}
      />
      <circle cx={cx + 26} cy={cy - 16} r={26} fill="url(#lampGlow)" />
      <circle
        cx={cx + 6}
        cy={cy - 16}
        r={3}
        fill="#ffe082"
        stroke="#6b5500"
        strokeWidth={0.6}
      >
        <animate
          attributeName="opacity"
          values="0.95;1;0.95"
          dur="2.6s"
          repeatCount="indefinite"
        />
      </circle>
    </g>
  );
}

/* ──────────────────────────  Building info card  ────────────────────────── */

/* Dimensioni in unità viewBox (vengono scalate insieme alla mappa).
   Il viewBox è alto ~940 unità; uno schermo da ~600px scala di ~0.64.
   Per leggere a 14-15px su schermo serve testo di ~22-26 in unità viewBox. */
const CARD_W = 620;
const CARD_H = 430;

function BuildingInfoOverlay({
  buildingId,
  onClose,
}: {
  buildingId: BuildingId;
  onClose: () => void;
}): JSX.Element | null {
  const b = BUILDINGS.find((x) => x.id === buildingId);
  if (!b) return null;

  const isHome = buildingId === "HOME";
  const meta: SpecialistMeta | typeof HOME_META = isHome
    ? HOME_META
    : SPECIALIST_META_BY_ROLE[buildingId];
  if (!meta) return null;

  const isTopRow = b.y < GRID_H / 2;
  const cx = b.x * T + (b.w * T) / 2;
  const cardX = Math.max(-25, Math.min(VBW + 25 - CARD_W, cx - CARD_W / 2));
  const cardY = isTopRow
    ? (b.y + b.h) * T + 14
    : b.y * T - CARD_H - 14;

  // Tip triangolare puntato verso il building
  const tipCx = Math.max(cardX + 36, Math.min(cardX + CARD_W - 36, cx));
  const tipY = isTopRow ? cardY : cardY + CARD_H;
  const tipDir = isTopRow ? -1 : 1; // -1 punta verso l'alto (building sopra)

  const hasTool = !isHome && "tool" in meta && meta.tool !== "—";

  return (
    <g style={{ pointerEvents: "auto" }} onClick={(e) => e.stopPropagation()}>
      {/* small connector triangle */}
      <polygon
        points={`${tipCx - 14},${tipY} ${tipCx + 14},${tipY} ${tipCx},${tipY + tipDir * 16}`}
        fill="#161826"
        stroke="#d4a574"
        strokeWidth={2}
      />
      <foreignObject
        x={cardX}
        y={cardY}
        width={CARD_W}
        height={CARD_H}
        style={{ overflow: "visible" }}
      >
        <div
          role="dialog"
          aria-labelledby="building-card-title"
          className="bg-paper border border-paper-edge rounded-2xl shadow-glass relative animate-fade-up"
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            color: "#efe7d2",
            boxShadow: "0 24px 48px -16px rgba(0,0,0,0.7)",
            padding: "22px 24px",
            borderWidth: 2,
          }}
        >
          {/* top accent */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: 5,
              background:
                "linear-gradient(to right, #d4a574, #f3c577, #c0c785)",
              borderTopLeftRadius: 14,
              borderTopRightRadius: 14,
            }}
          />
          <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
            <span
              aria-hidden="true"
              style={{ fontSize: 56, lineHeight: 1, marginTop: 2 }}
            >
              {meta.emoji}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                id="building-card-title"
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "#f3c577",
                  lineHeight: 1.15,
                }}
              >
                {isHome ? "Casa" : meta.label}
              </div>
              <div
                style={{
                  fontSize: 20,
                  color: "#cbb888",
                  fontStyle: "italic",
                  marginTop: 6,
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <span>{meta.building}</span>
                {hasTool && (
                  <code
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontStyle: "normal",
                      fontSize: 18,
                      padding: "3px 10px",
                      borderRadius: 6,
                      border: "1px solid #4a3f2e",
                      background: "#0e0f18",
                      color: "#f3c577",
                    }}
                  >
                    {"tool" in meta ? meta.tool : ""}
                  </code>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi card"
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 24,
                color: "#a89274",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "2px 12px",
                lineHeight: 1,
              }}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <p
            style={{
              fontSize: 22,
              lineHeight: 1.55,
              color: "#cbb888",
              marginTop: 22,
              marginBottom: 0,
            }}
          >
            {meta.description}
          </p>
        </div>
      </foreignObject>
    </g>
  );
}

function seededTrees(
  tiles: number[][],
): Array<{ x: number; y: number; v: "round" | "tall"; jx: number; jy: number }> {
  const out: Array<{
    x: number;
    y: number;
    v: "round" | "tall";
    jx: number;
    jy: number;
  }> = [];
  let seed = 9;
  const rand = (): number => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const isBuildingAdj = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const t = tiles[y + dy]?.[x + dx];
        if (t === TILE.BUILDING) return true;
      }
    }
    return false;
  };
  for (let y = 0; y < tiles.length; y++) {
    const row = tiles[y];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== TILE.GRASS) continue;
      if (isBuildingAdj(x, y)) continue;
      if (rand() < 0.18) {
        out.push({
          x,
          y,
          v: rand() < 0.4 ? "tall" : "round",
          jx: Math.round((rand() - 0.5) * 12),
          jy: Math.round((rand() - 0.5) * 10),
        });
      }
    }
  }
  return out;
}
