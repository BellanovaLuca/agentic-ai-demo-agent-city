import type { BuildingDef } from "./mapConfig";
import type { SpecialistRole } from "../agents/types";

/**
 * Top-down architectural renderers for each building.
 * Each function receives the rectangle (px, py, w, h) in SVG units (1 logical
 * tile = 40px) and returns the SVG content (without the outer <g>).
 */

interface Args {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ──────────────────────────────  HOME  ────────────────────────────── */
function Cottage({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      {/* roof body — terracotta with subtle gradient via two-tone */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        fill="#b5654a"
        stroke="#3d2316"
        strokeWidth={1.4}
      />
      {/* pyramid roof ridges (X shape) */}
      <g stroke="#3d2316" strokeWidth={1.2} strokeLinecap="round" opacity={0.55}>
        <line x1={x} y1={y} x2={cx} y2={cy} />
        <line x1={x + w} y1={y} x2={cx} y2={cy} />
        <line x1={x} y1={y + h} x2={cx} y2={cy} />
        <line x1={x + w} y1={y + h} x2={cx} y2={cy} />
      </g>
      {/* shaded slopes */}
      <polygon
        points={`${x},${y} ${cx},${cy} ${x},${y + h}`}
        fill="#8a4a36"
        opacity={0.25}
      />
      <polygon
        points={`${x + w},${y} ${cx},${cy} ${x + w},${y + h}`}
        fill="#d27a5a"
        opacity={0.22}
      />
      {/* chimney */}
      <rect
        x={cx + w * 0.22}
        y={cy - 7}
        width={6}
        height={9}
        rx={1}
        fill="#3d2316"
      />
      <rect x={cx + w * 0.22 - 1} y={cy - 10} width={8} height={3} fill="#5a3a26" />
      {/* door indicator at south edge */}
      <rect
        x={cx - 5}
        y={y + h - 6}
        width={10}
        height={6}
        rx={1}
        fill="#3d2316"
      />
    </>
  );
}

/* ────────────────────────  RESEARCHER · library  ───────────────────── */
function Library({ x, y, w, h }: Args): JSX.Element {
  return (
    <>
      {/* base */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#d4bf91"
        stroke="#5a4727"
        strokeWidth={1.4}
      />
      {/* horizontal roof tiles */}
      <g stroke="#a08d6a" strokeWidth={1} opacity={0.7}>
        {Array.from({ length: 5 }, (_, i) => (
          <line
            key={i}
            x1={x + 6}
            y1={y + 12 + i * ((h - 24) / 4)}
            x2={x + w - 6}
            y2={y + 12 + i * ((h - 24) / 4)}
          />
        ))}
      </g>
      {/* columns hint as dots along south edge */}
      <g fill="#5a4727">
        {Array.from({ length: 5 }, (_, i) => (
          <circle
            key={i}
            cx={x + 12 + i * ((w - 24) / 4)}
            cy={y + h - 6}
            r={2.4}
          />
        ))}
      </g>
      {/* portico — small rect protruding south */}
      <rect
        x={x + w * 0.3}
        y={y + h - 2}
        width={w * 0.4}
        height={10}
        fill="#a89270"
        stroke="#5a4727"
        strokeWidth={1}
      />
      {/* door */}
      <rect
        x={x + w / 2 - 6}
        y={y + h - 2}
        width={12}
        height={10}
        fill="#3d2316"
      />
    </>
  );
}

/* ───────────────────────────  WRITER · studio  ───────────────────────── */
function WriterStudio({ x, y, w, h }: Args): JSX.Element {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#c98c70"
        stroke="#4a2a18"
        strokeWidth={1.4}
      />
      {/* diagonal shingles via line pattern */}
      <g stroke="#7a4a30" strokeWidth={0.8} opacity={0.55}>
        {Array.from({ length: 8 }, (_, i) => (
          <line
            key={i}
            x1={x + i * (w / 8)}
            y1={y + h}
            x2={x + i * (w / 8) + h * 0.6}
            y2={y}
          />
        ))}
      </g>
      {/* central skylight */}
      <rect
        x={x + w / 2 - 14}
        y={y + h / 2 - 9}
        width={28}
        height={18}
        rx={2}
        fill="#e8d4b8"
        stroke="#4a2a18"
        strokeWidth={1.2}
      />
      <line
        x1={x + w / 2}
        y1={y + h / 2 - 9}
        x2={x + w / 2}
        y2={y + h / 2 + 9}
        stroke="#4a2a18"
        strokeWidth={0.8}
      />
      {/* door */}
      <rect
        x={x + w / 2 - 5}
        y={y + h - 6}
        width={10}
        height={6}
        fill="#3d2316"
      />
    </>
  );
}

/* ───────────────────────────  CODER · lab  ───────────────────────────── */
function Lab({ x, y, w, h }: Args): JSX.Element {
  const gridX = 4;
  const gridY = 3;
  const cellW = (w - 16) / gridX;
  const cellH = (h - 16) / gridY;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#6c7e90"
        stroke="#22303e"
        strokeWidth={1.4}
      />
      {/* solar panel grid */}
      <g>
        {Array.from({ length: gridX * gridY }, (_, i) => {
          const gx = i % gridX;
          const gy = Math.floor(i / gridX);
          return (
            <rect
              key={i}
              x={x + 8 + gx * cellW + 1}
              y={y + 8 + gy * cellH + 1}
              width={cellW - 2}
              height={cellH - 2}
              fill={(gx + gy) % 2 === 0 ? "#3f5266" : "#52687a"}
              stroke="#22303e"
              strokeWidth={0.6}
            />
          );
        })}
      </g>
      {/* central glass dome */}
      <circle
        cx={x + w / 2}
        cy={y + h / 2}
        r={9}
        fill="#a4c8e3"
        stroke="#22303e"
        strokeWidth={1.2}
        opacity={0.9}
      />
      {/* door */}
      <rect
        x={x + w / 2 - 5}
        y={y + h - 6}
        width={10}
        height={6}
        fill="#22303e"
      />
    </>
  );
}

/* ────────────────────────  CRITIC · courthouse  ────────────────────── */
function Courthouse({ x, y, w, h }: Args): JSX.Element {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#e6dfc8"
        stroke="#3a3020"
        strokeWidth={1.4}
      />
      {/* roof horizontal lines */}
      <g stroke="#a89d7e" strokeWidth={0.8} opacity={0.6}>
        {Array.from({ length: 4 }, (_, i) => (
          <line
            key={i}
            x1={x + 8}
            y1={y + 8 + i * ((h - 16) / 3)}
            x2={x + w - 8}
            y2={y + 8 + i * ((h - 16) / 3)}
          />
        ))}
      </g>
      {/* central seal / decorative diamond */}
      <g>
        <circle
          cx={x + w / 2}
          cy={y + h / 2 - 4}
          r={10}
          fill="#c8be9e"
          stroke="#3a3020"
          strokeWidth={1.1}
        />
        <path
          d={`M ${x + w / 2} ${y + h / 2 - 11} L ${x + w / 2 + 5} ${y + h / 2 - 4} L ${x + w / 2} ${y + h / 2 + 3} L ${x + w / 2 - 5} ${y + h / 2 - 4} Z`}
          fill="#8a7e5a"
        />
      </g>
      {/* steps in front (south) */}
      <g fill="none" stroke="#3a3020" strokeWidth={0.9} opacity={0.55}>
        <line x1={x + 6} y1={y + h - 4} x2={x + w - 6} y2={y + h - 4} />
        <line x1={x + 10} y1={y + h - 8} x2={x + w - 10} y2={y + h - 8} />
        <line x1={x + 14} y1={y + h - 12} x2={x + w - 14} y2={y + h - 12} />
      </g>
      {/* pediment — triangle on the north (since CRITIC is in bottom row, "front" faces up) */}
      <polygon
        points={`${x + w * 0.25},${y} ${x + w * 0.75},${y} ${x + w / 2},${y - 14}`}
        fill="#e6dfc8"
        stroke="#3a3020"
        strokeWidth={1.2}
      />
      <line
        x1={x + w * 0.32}
        y1={y - 1}
        x2={x + w * 0.68}
        y2={y - 1}
        stroke="#3a3020"
        strokeWidth={0.8}
      />
    </>
  );
}

/* ─────────────────────────  ANALYST · observatory  ─────────────────────── */
function Observatory({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#6e8e7b"
        stroke="#2c3a30"
        strokeWidth={1.4}
      />
      {/* roof concentric rings */}
      <g stroke="#3f5b4b" strokeWidth={0.8} opacity={0.6} fill="none">
        <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} />
        <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} />
      </g>
      {/* central dome */}
      <circle
        cx={cx}
        cy={cy}
        r={Math.min(w, h) * 0.32}
        fill="#9fc0aa"
        stroke="#2c3a30"
        strokeWidth={1.4}
      />
      <circle
        cx={cx}
        cy={cy}
        r={Math.min(w, h) * 0.32}
        fill="url(#domeHi)"
      />
      {/* telescope slit */}
      <rect
        x={cx - 2}
        y={cy - Math.min(w, h) * 0.32}
        width={4}
        height={Math.min(w, h) * 0.45}
        fill="#1b2218"
        opacity={0.9}
      />
      {/* door (south for top row, north for bottom — analyst is bottom) */}
      <rect x={cx - 5} y={y - 1} width={10} height={6} fill="#1b2218" />
    </>
  );
}

/* ─────────────────────────  DESIGNER · atelier  ───────────────────────── */
function Atelier({ x, y, w, h }: Args): JSX.Element {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#c98ba0"
        stroke="#4a2230"
        strokeWidth={1.4}
      />
      {/* asymmetric skylight (large angled glass) */}
      <polygon
        points={`${x + 8},${y + 8} ${x + w * 0.7},${y + 8} ${x + w - 8},${y + h * 0.55} ${x + w * 0.4},${y + h * 0.55}`}
        fill="#e6d3da"
        stroke="#4a2230"
        strokeWidth={1.2}
        opacity={0.95}
      />
      {/* skylight grid lines */}
      <g stroke="#4a2230" strokeWidth={0.6} opacity={0.6}>
        <line
          x1={x + w * 0.28}
          y1={y + 8}
          x2={x + w * 0.62}
          y2={y + h * 0.55}
        />
        <line
          x1={x + w * 0.5}
          y1={y + 8}
          x2={x + w * 0.84}
          y2={y + h * 0.55}
        />
      </g>
      {/* paint splotches */}
      <circle cx={x + w * 0.22} cy={y + h * 0.75} r={4} fill="#a04050" />
      <circle cx={x + w * 0.32} cy={y + h * 0.82} r={2.5} fill="#d4a574" />
      <circle cx={x + w * 0.16} cy={y + h * 0.82} r={2} fill="#6a7a4d" />
      {/* door (north for bottom row) */}
      <rect x={x + w / 2 - 5} y={y - 1} width={10} height={6} fill="#4a2230" />
    </>
  );
}

/* ────────────────────  STRATEGIST · citadel  ─────────────────────────── */
function Citadel({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={1}
        fill="#a89272"
        stroke="#3a2e1f"
        strokeWidth={1.4}
      />
      {/* crenellations along the top edge */}
      <g fill="#a89272" stroke="#3a2e1f" strokeWidth={1}>
        {Array.from({ length: 6 }, (_, i) => (
          <rect
            key={i}
            x={x + 3 + i * ((w - 6) / 6)}
            y={y - 4}
            width={(w - 6) / 6 - 2}
            height={5}
          />
        ))}
      </g>
      {/* corner towers */}
      {(
        [
          [x - 3, y - 3],
          [x + w - 6, y - 3],
          [x - 3, y + h - 6],
          [x + w - 6, y + h - 6],
        ] as const
      ).map(([tx, ty], i) => (
        <g key={i}>
          <rect
            x={tx}
            y={ty}
            width={9}
            height={9}
            rx={1}
            fill="#8c7656"
            stroke="#3a2e1f"
            strokeWidth={1}
          />
          <rect x={tx + 2} y={ty - 3} width={1.6} height={3} fill="#3a2e1f" />
          <rect
            x={tx + 5.4}
            y={ty - 3}
            width={1.6}
            height={3}
            fill="#3a2e1f"
          />
        </g>
      ))}
      {/* central chess-like icon */}
      <g stroke="#3a2e1f" strokeWidth={1.1} fill="#d8c79c">
        <rect x={cx - 7} y={cy - 5} width={14} height={3} />
        <rect x={cx - 5} y={cy - 2} width={10} height={6} />
        <rect x={cx - 7} y={cy + 4} width={14} height={2.5} />
      </g>
      {/* gate */}
      <rect
        x={cx - 5}
        y={y + h - 6}
        width={10}
        height={6}
        fill="#3a2e1f"
      />
    </>
  );
}

/* ─────────────────────────  ECONOMIST · stock house  ────────────────────── */
function StockHouse({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#c4a87a"
        stroke="#4a3a20"
        strokeWidth={1.4}
      />
      {/* pediment on top */}
      <polygon
        points={`${x},${y} ${x + w},${y} ${cx},${y - 10}`}
        fill="#c4a87a"
        stroke="#4a3a20"
        strokeWidth={1.2}
      />
      {/* greek-style column dots along front */}
      <g fill="#4a3a20">
        {Array.from({ length: 5 }, (_, i) => (
          <circle
            key={i}
            cx={x + 10 + i * ((w - 20) / 4)}
            cy={y + 6}
            r={2}
          />
        ))}
      </g>
      {/* candlestick chart inside */}
      <g>
        <line
          x1={x + 8}
          y1={cy + 6}
          x2={x + w - 8}
          y2={cy + 6}
          stroke="#4a3a20"
          strokeWidth={0.8}
          opacity={0.7}
        />
        {/* up candles */}
        <g fill="#3d7a4e" stroke="#1f3d27" strokeWidth={0.6}>
          <rect x={cx - 18} y={cy - 2} width={4} height={6} />
          <rect x={cx - 10} y={cy - 4} width={4} height={8} />
        </g>
        {/* down candle */}
        <g fill="#b84850" stroke="#5a2024" strokeWidth={0.6}>
          <rect x={cx - 2} y={cy + 0} width={4} height={5} />
        </g>
        <g fill="#3d7a4e" stroke="#1f3d27" strokeWidth={0.6}>
          <rect x={cx + 6} y={cy - 6} width={4} height={10} />
          <rect x={cx + 14} y={cy - 8} width={4} height={12} />
        </g>
        {/* trend arrow */}
        <path
          d={`M ${cx - 16} ${cy + 4} L ${cx + 16} ${cy - 8}`}
          stroke="#3d7a4e"
          strokeWidth={1.4}
          fill="none"
        />
      </g>
      {/* door */}
      <rect
        x={cx - 5}
        y={y + h - 6}
        width={10}
        height={6}
        fill="#4a3a20"
      />
    </>
  );
}

/* ─────────────────────────  ENGINEER · workshop  ────────────────────────── */
function Workshop({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={1}
        fill="#9a8a6e"
        stroke="#2a2218"
        strokeWidth={1.4}
      />
      {/* sawtooth roof — characteristic of industrial workshops */}
      <g stroke="#2a2218" strokeWidth={0.9} fill="#7e6f56">
        {Array.from({ length: 4 }, (_, i) => {
          const sx = x + 4 + i * ((w - 8) / 4);
          const sw = (w - 8) / 4;
          return (
            <polygon
              key={i}
              points={`${sx},${y + 6} ${sx + sw * 0.6},${y + 6} ${sx + sw * 0.6},${y + 14} ${sx + sw},${y + 14}`}
            />
          );
        })}
      </g>
      {/* gear in centre */}
      <g stroke="#2a2218" strokeWidth={1} fill="#d4a574">
        <circle cx={cx} cy={cy + 2} r={7} />
        {Array.from({ length: 8 }, (_, i) => {
          const ang = (i / 8) * Math.PI * 2;
          const ox = Math.cos(ang) * 9;
          const oy = Math.sin(ang) * 9;
          return (
            <rect
              key={i}
              x={cx + ox - 1.4}
              y={cy + 2 + oy - 1.4}
              width={2.8}
              height={2.8}
              transform={`rotate(${(ang * 180) / Math.PI} ${cx + ox} ${cy + 2 + oy})`}
            />
          );
        })}
        <circle cx={cx} cy={cy + 2} r={2.5} fill="#2a2218" />
      </g>
      {/* chimney */}
      <rect
        x={x + w - 8}
        y={y - 6}
        width={5}
        height={10}
        fill="#3a2f24"
      />
      <ellipse
        cx={x + w - 5.5}
        cy={y - 9}
        rx={3.5}
        ry={2}
        fill="#d4cbb5"
        opacity={0.55}
      />
      {/* door (north — bottom row) */}
      <rect x={cx - 5} y={y - 1} width={10} height={6} fill="#2a2218" />
    </>
  );
}

/* ─────────────────────────  LEGAL · notary office  ──────────────────────── */
function Notary({ x, y, w, h }: Args): JSX.Element {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill="#e3d4b2"
        stroke="#4a3a22"
        strokeWidth={1.4}
      />
      {/* horizontal lines, like rolled parchment edges */}
      <g stroke="#9c8456" strokeWidth={0.7} opacity={0.65}>
        {Array.from({ length: 5 }, (_, i) => (
          <line
            key={i}
            x1={x + 8}
            y1={y + 10 + i * ((h - 22) / 4)}
            x2={x + w - 8}
            y2={y + 10 + i * ((h - 22) / 4)}
          />
        ))}
      </g>
      {/* wax seal */}
      <g>
        <circle
          cx={cx}
          cy={cy + 2}
          r={9}
          fill="#a8323a"
          stroke="#5a1a20"
          strokeWidth={1.2}
        />
        <circle
          cx={cx}
          cy={cy + 2}
          r={5.5}
          fill="none"
          stroke="#5a1a20"
          strokeWidth={0.8}
          opacity={0.6}
        />
        <text
          x={cx}
          y={cy + 5.5}
          textAnchor="middle"
          fontSize={9}
          fontWeight={700}
          fill="#f4e0c0"
          style={{ pointerEvents: "none" }}
        >
          §
        </text>
      </g>
      {/* ribbon tails */}
      <polygon
        points={`${cx - 2},${cy + 10} ${cx - 7},${cy + 18} ${cx + 1},${cy + 14}`}
        fill="#a8323a"
        stroke="#5a1a20"
        strokeWidth={0.7}
      />
      <polygon
        points={`${cx + 2},${cy + 10} ${cx + 7},${cy + 18} ${cx - 1},${cy + 14}`}
        fill="#8a282e"
        stroke="#5a1a20"
        strokeWidth={0.7}
      />
      {/* door (north — bottom row) */}
      <rect x={cx - 5} y={y - 1} width={10} height={6} fill="#4a3a22" />
    </>
  );
}

const RENDERERS: Record<string, (args: Args) => JSX.Element> = {
  HOME: Cottage,
  RESEARCHER: Library,
  WRITER: WriterStudio,
  CODER: Lab,
  CRITIC: Courthouse,
  ANALYST: Observatory,
  DESIGNER: Atelier,
  STRATEGIST: Citadel,
  ECONOMIST: StockHouse,
  ENGINEER: Workshop,
  LEGAL: Notary,
};

export function renderBuilding(
  b: BuildingDef,
  tileSize: number,
): JSX.Element {
  const x = b.x * tileSize;
  const y = b.y * tileSize;
  const w = b.w * tileSize;
  const h = b.h * tileSize;
  const Renderer = RENDERERS[b.id];
  if (!Renderer) return <></>;
  return <Renderer x={x} y={y} w={w} h={h} />;
}

export type { SpecialistRole };
