import type { SilhouetteType } from "./cityLayout";

/**
 * 11 silhouette di edifici per la side-view notturna.
 * Ciascuna disegnata in un bbox (0,0)–(w,h), fondazioni a y=h.
 * Le finestre si accendono d'oro quando l'edificio è "attivo".
 */

export const CITY_COLORS = {
  silhouetteFill: "#08100f",
  silhouetteEdge: "rgba(216,206,184,0.12)",
  silhouetteEdgeActive: "rgba(232,200,120,0.55)",
  windowOff: "#0a1416",
  windowOn: "#f0cb74",
  windowHalo: "rgba(240,203,116,0.35)",
  gold: "#e8c878",
  goldSoft: "rgba(232,200,120,0.5)",
  sky0: "#0a1018",
  sky1: "#162230",
  sky2: "#1f2f3e",
  groundFill: "#05090a",
  streetLine: "rgba(216,206,184,0.10)",
  ink: "#e4dccb",
  inkSoft: "#bdb39f",
  inkDim: "#7d7768",
} as const;

interface WindowProps {
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
  delay?: number;
}

const Window = ({ x, y, w, h, active, delay = 0 }: WindowProps): JSX.Element => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={CITY_COLORS.windowOff} />
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      fill={CITY_COLORS.windowOn}
      style={{ opacity: active ? 1 : 0, transition: `opacity .35s ease ${delay}ms` }}
    />
    <rect
      x={x - 1.2}
      y={y - 1.2}
      width={w + 2.4}
      height={h + 2.4}
      fill={CITY_COLORS.windowHalo}
      style={{
        opacity: active ? 0.7 : 0,
        transition: `opacity .35s ease ${delay}ms`,
        filter: "blur(1.5px)",
      }}
    />
  </g>
);

const Sil = ({ d, active }: { d: string; active: boolean }): JSX.Element => (
  <path
    d={d}
    fill={CITY_COLORS.silhouetteFill}
    stroke={active ? CITY_COLORS.silhouetteEdgeActive : CITY_COLORS.silhouetteEdge}
    strokeWidth={0.6}
    style={{ transition: "stroke .4s ease" }}
  />
);

interface BuildingProps {
  w: number;
  h: number;
  active: boolean;
}

// CASA — peaked house with chimney + small windows + door
const House = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M ${w * 0.08} ${h * 0.35} L ${w * 0.5} ${h * 0.04} L ${w * 0.92} ${h * 0.35} L ${w * 0.92} ${h} L ${w * 0.08} ${h} Z`}
    />
    <Sil
      active={active}
      d={`M ${w * 0.72} ${h * 0.18} L ${w * 0.82} ${h * 0.18} L ${w * 0.82} ${h * 0.32} L ${w * 0.72} ${h * 0.32} Z`}
    />
    <Window x={w * 0.18} y={h * 0.5} w={w * 0.18} h={h * 0.18} active={active} delay={0} />
    <Window x={w * 0.62} y={h * 0.5} w={w * 0.18} h={h * 0.18} active={active} delay={60} />
    <Window x={w * 0.42} y={h * 0.72} w={w * 0.16} h={h * 0.28} active={active} delay={30} />
  </g>
);

// BIBLIOTECA — classical library: pediment + colonnade
const Temple = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M 0 ${h} L 0 ${h * 0.92} L ${w * 0.04} ${h * 0.92} L ${w * 0.04} ${h * 0.32} L ${w * 0.02} ${h * 0.32} L ${w * 0.5} ${h * 0.04} L ${w * 0.98} ${h * 0.32} L ${w * 0.96} ${h * 0.32} L ${w * 0.96} ${h * 0.92} L ${w} ${h * 0.92} L ${w} ${h} Z`}
    />
    {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((px, i) => (
      <Window
        key={i}
        x={w * px}
        y={h * 0.42}
        w={w * 0.06}
        h={h * 0.42}
        active={active}
        delay={i * 50}
      />
    ))}
    <Window x={w * 0.46} y={h * 0.18} w={w * 0.08} h={h * 0.05} active={active} delay={20} />
  </g>
);

// STUDIO — narrow tall with arched top + 4 stories windows
const Narrow = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M 0 ${h} L 0 ${h * 0.12} Q ${w * 0.5} ${-h * 0.02} ${w} ${h * 0.12} L ${w} ${h} Z`}
    />
    {[0.18, 0.38, 0.58, 0.78].map((py, i) => (
      <Window
        key={i}
        x={w * 0.22}
        y={h * py}
        w={w * 0.56}
        h={h * 0.13}
        active={active}
        delay={i * 60}
      />
    ))}
  </g>
);

// ATELIER — slanted skylight roof + body windows
const Atelier = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M 0 ${h} L 0 ${h * 0.45} L ${w} ${h * 0.18} L ${w} ${h} Z`}
    />
    {[0.05, 0.24, 0.43, 0.62, 0.81].map((px, i) => {
      const y = h * 0.45 - h * 0.27 * px;
      return (
        <Window
          key={i}
          x={w * px}
          y={y - h * 0.04}
          w={w * 0.13}
          h={h * 0.07}
          active={active}
          delay={i * 40}
        />
      );
    })}
    <Window x={w * 0.1} y={h * 0.55} w={w * 0.35} h={h * 0.3} active={active} delay={50} />
    <Window x={w * 0.55} y={h * 0.58} w={w * 0.12} h={h * 0.16} active={active} delay={80} />
    <Window x={w * 0.75} y={h * 0.58} w={w * 0.12} h={h * 0.16} active={active} delay={110} />
  </g>
);

// LABORATORIO — block with smokestack
const Industrial = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M 0 ${h} L 0 ${h * 0.22} L ${w * 0.7} ${h * 0.22} L ${w * 0.7} ${h * 0.05} L ${w * 0.82} ${h * 0.05} L ${w * 0.82} ${h * 0.22} L ${w} ${h * 0.22} L ${w} ${h} Z`}
    />
    <Sil
      active={active}
      d={`M ${w * 0.68} ${h * 0.05} L ${w * 0.84} ${h * 0.05} L ${w * 0.83} ${h * 0.02} L ${w * 0.69} ${h * 0.02} Z`}
    />
    {[0.1, 0.27, 0.44].map((px, c) =>
      [0.32, 0.52, 0.72].map((py, r) => (
        <Window
          key={`${c}-${r}`}
          x={w * px}
          y={h * py}
          w={w * 0.14}
          h={h * 0.13}
          active={active}
          delay={(r + c) * 40}
        />
      )),
    )}
    <Window x={w * 0.78} y={h * 0.42} w={w * 0.1} h={h * 0.1} active={active} delay={120} />
    <Window x={w * 0.78} y={h * 0.62} w={w * 0.1} h={h * 0.1} active={active} delay={150} />
  </g>
);

// OFFICINA — sawtooth workshop
const Sawtooth = ({ w, h, active }: BuildingProps): JSX.Element => {
  const peaks = 4;
  const peakW = w / peaks;
  const roofTop = h * 0.1;
  const roofBase = h * 0.45;
  let path = `M 0 ${h} L 0 ${roofBase} `;
  for (let i = 0; i < peaks; i++) {
    const x0 = i * peakW;
    path += `L ${x0} ${roofTop} L ${x0 + peakW * 0.85} ${roofBase} `;
  }
  path += `L ${w} ${roofBase} L ${w} ${h} Z`;
  return (
    <g>
      <Sil active={active} d={path} />
      {Array.from({ length: peaks }).map((_, i) => (
        <Window
          key={`s-${i}`}
          x={i * peakW + peakW * 0.15}
          y={h * 0.22}
          w={peakW * 0.55}
          h={h * 0.18}
          active={active}
          delay={i * 60}
        />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <Window
          key={`b-${i}`}
          x={w * (0.04 + i * 0.16)}
          y={h * 0.62}
          w={w * 0.1}
          h={h * 0.22}
          active={active}
          delay={80 + i * 40}
        />
      ))}
    </g>
  );
};

// OSSERVATORIO — base + hemispherical dome + telescope slit
const Observatory = ({ w, h, active }: BuildingProps): JSX.Element => {
  const baseTop = h * 0.4;
  const domeR = w * 0.42;
  const domeCx = w * 0.5;
  const domeCy = baseTop;
  return (
    <g>
      <Sil
        active={active}
        d={`M 0 ${h} L 0 ${baseTop} L ${w} ${baseTop} L ${w} ${h} Z`}
      />
      <Sil
        active={active}
        d={`M ${domeCx - domeR} ${domeCy} A ${domeR} ${domeR} 0 0 1 ${domeCx + domeR} ${domeCy} Z`}
      />
      <rect
        x={domeCx - w * 0.025}
        y={domeCy - domeR + 4}
        width={w * 0.05}
        height={domeR - 2}
        fill={CITY_COLORS.groundFill}
      />
      <rect
        x={domeCx - w * 0.025}
        y={domeCy - domeR + 4}
        width={w * 0.05}
        height={domeR - 2}
        fill={CITY_COLORS.windowOn}
        style={{ opacity: active ? 0.75 : 0, transition: "opacity .4s" }}
      />
      <WindowGrid
        x={w * 0.08}
        y={h * 0.48}
        w={w * 0.84}
        h={h * 0.42}
        rows={2}
        cols={4}
        ww={w * 0.13}
        wh={h * 0.13}
        active={active}
      />
    </g>
  );
};

// TRIBUNALE — wide classical court: columns + pediment + dome
const Court = ({ w, h, active }: BuildingProps): JSX.Element => {
  const colCount = 8;
  const baseTop = h * 0.32;
  const pedimentTop = h * 0.06;
  return (
    <g>
      <Sil
        active={active}
        d={`M 0 ${h} L 0 ${h * 0.94} L ${w * 0.03} ${h * 0.94} L ${w * 0.03} ${baseTop} L ${w * 0.04} ${baseTop} L ${w * 0.5} ${pedimentTop} L ${w * 0.96} ${baseTop} L ${w * 0.97} ${baseTop} L ${w * 0.97} ${h * 0.94} L ${w} ${h * 0.94} L ${w} ${h} Z`}
      />
      <Sil
        active={active}
        d={`M ${w * 0.43} ${pedimentTop + 2} A ${w * 0.07} ${h * 0.04} 0 0 1 ${w * 0.57} ${pedimentTop + 2} L ${w * 0.57} ${pedimentTop + h * 0.005} L ${w * 0.43} ${pedimentTop + h * 0.005} Z`}
      />
      <rect
        x={w * 0.495}
        y={pedimentTop - h * 0.03}
        width={w * 0.01}
        height={h * 0.04}
        fill={CITY_COLORS.silhouetteFill}
      />
      {Array.from({ length: colCount }).map((_, i) => {
        const cellW = (w * 0.86) / colCount;
        const px = w * 0.07 + i * cellW + cellW * 0.3;
        return (
          <Window
            key={i}
            x={px}
            y={h * 0.4}
            w={cellW * 0.42}
            h={h * 0.5}
            active={active}
            delay={i * 35}
          />
        );
      })}
    </g>
  );
};

// NOTAIO — narrow tall tower with crenelated top
const Tower = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M ${w * 0.1} ${h} L ${w * 0.1} ${h * 0.08} L ${w * 0.2} ${h * 0.08} L ${w * 0.2} ${h * 0.04} L ${w * 0.36} ${h * 0.04} L ${w * 0.36} ${h * 0.08} L ${w * 0.46} ${h * 0.08} L ${w * 0.46} ${h * 0.04} L ${w * 0.62} ${h * 0.04} L ${w * 0.62} ${h * 0.08} L ${w * 0.72} ${h * 0.08} L ${w * 0.72} ${h * 0.04} L ${w * 0.88} ${h * 0.04} L ${w * 0.88} ${h * 0.08} L ${w * 0.96} ${h * 0.08} L ${w * 0.96} ${h * 0.16} L ${w * 0.92} ${h * 0.16} L ${w * 0.92} ${h} Z`}
    />
    {[0.2, 0.36, 0.52, 0.68, 0.84].map((py, i) => (
      <Window
        key={i}
        x={w * 0.42}
        y={h * py}
        w={w * 0.16}
        h={h * 0.1}
        active={active}
        delay={i * 50}
      />
    ))}
  </g>
);

// CITTADELLA — fortress with battlements + tower + flag
const Fortress = ({ w, h, active }: BuildingProps): JSX.Element => {
  const battlementY = h * 0.3;
  const merlonY = h * 0.22;
  let topPath = `M 0 ${h} L 0 ${battlementY} `;
  const merlons = 8;
  const mW = w / merlons;
  for (let i = 0; i < merlons; i++) {
    const x0 = i * mW;
    topPath +=
      `L ${x0 + mW * 0.1} ${battlementY} ` +
      `L ${x0 + mW * 0.1} ${merlonY} ` +
      `L ${x0 + mW * 0.5} ${merlonY} ` +
      `L ${x0 + mW * 0.5} ${battlementY} `;
  }
  topPath += `L ${w} ${battlementY} L ${w} ${h} Z`;
  return (
    <g>
      <Sil active={active} d={topPath} />
      <Sil
        active={active}
        d={`M ${w * 0.78} ${h * 0.3} L ${w * 0.78} ${h * 0.08} L ${w * 0.98} ${h * 0.08} L ${w * 0.98} ${h * 0.3} Z`}
      />
      <Sil
        active={active}
        d={`M ${w * 0.78} ${h * 0.08} L ${w * 0.8} ${h * 0.08} L ${w * 0.8} ${h * 0.04} L ${w * 0.86} ${h * 0.04} L ${w * 0.86} ${h * 0.08} L ${w * 0.9} ${h * 0.08} L ${w * 0.9} ${h * 0.04} L ${w * 0.96} ${h * 0.04} L ${w * 0.96} ${h * 0.08} L ${w * 0.98} ${h * 0.08} L ${w * 0.98} ${h * 0.12} L ${w * 0.78} ${h * 0.12} Z`}
      />
      <rect
        x={w * 0.875}
        y={h * -0.02}
        width={w * 0.005}
        height={h * 0.06}
        fill={CITY_COLORS.silhouetteFill}
      />
      <path
        d={`M ${w * 0.88} ${h * -0.01} L ${w * 0.96} ${h * 0.01} L ${w * 0.88} ${h * 0.03} Z`}
        fill={CITY_COLORS.goldSoft}
        opacity={active ? 1 : 0.6}
      />
      {[0.12, 0.18, 0.24].map((py, i) => (
        <Window
          key={`t${i}`}
          x={w * 0.84}
          y={h * py}
          w={w * 0.07}
          h={h * 0.04}
          active={active}
          delay={i * 50}
        />
      ))}
      {[0.06, 0.2, 0.34, 0.48, 0.62].map((px, i) => (
        <Window
          key={`w${i}`}
          x={w * px}
          y={h * 0.42}
          w={w * 0.04}
          h={h * 0.2}
          active={active}
          delay={60 + i * 40}
        />
      ))}
      <Window x={w * 0.3} y={h * 0.7} w={w * 0.18} h={h * 0.3} active={active} delay={120} />
    </g>
  );
};

// BORSA — tall office tower with dense window grid
const Office = ({ w, h, active }: BuildingProps): JSX.Element => (
  <g>
    <Sil
      active={active}
      d={`M 0 ${h} L 0 ${h * 0.04} L ${w} ${h * 0.04} L ${w} ${h} Z`}
    />
    <rect
      x={w * 0.48}
      y={-h * 0.04}
      width={w * 0.04}
      height={h * 0.08}
      fill={CITY_COLORS.silhouetteFill}
    />
    <WindowGrid
      x={w * 0.08}
      y={h * 0.1}
      w={w * 0.84}
      h={h * 0.8}
      rows={11}
      cols={4}
      ww={w * 0.14}
      wh={h * 0.04}
      active={active}
    />
  </g>
);

interface WindowGridProps {
  x: number;
  y: number;
  w: number;
  h: number;
  rows: number;
  cols: number;
  ww: number;
  wh: number;
  active: boolean;
}

const WindowGrid = ({
  x,
  y,
  w,
  h,
  rows,
  cols,
  ww,
  wh,
  active,
}: WindowGridProps): JSX.Element => {
  const cells: JSX.Element[] = [];
  const cellW = w / cols;
  const cellH = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + c * cellW + (cellW - ww) / 2;
      const wy = y + r * cellH + (cellH - wh) / 2;
      cells.push(
        <Window
          key={`${r}-${c}`}
          x={wx}
          y={wy}
          w={ww}
          h={wh}
          active={active}
          delay={(r + c) * 35}
        />,
      );
    }
  }
  return <g>{cells}</g>;
};

const RENDERERS: Record<
  SilhouetteType,
  (props: BuildingProps) => JSX.Element
> = {
  house: House,
  temple: Temple,
  narrow: Narrow,
  atelier: Atelier,
  industrial: Industrial,
  sawtooth: Sawtooth,
  observatory: Observatory,
  court: Court,
  tower: Tower,
  fortress: Fortress,
  office: Office,
};

export function Silhouette({
  type,
  w,
  h,
  active,
}: {
  type: SilhouetteType;
  w: number;
  h: number;
  active: boolean;
}): JSX.Element | null {
  const R = RENDERERS[type];
  return R ? <R w={w} h={h} active={active} /> : null;
}
