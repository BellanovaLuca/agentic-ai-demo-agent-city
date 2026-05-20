/**
 * SVG cielo stellato riusabile come sfondo di dialog.
 * Anchored absolute inside its parent (parent should be position: relative).
 * Heredita il border-radius del genitore.
 */

const SKY_STARS = (() => {
  const out: Array<{ x: number; y: number; r: number; o: number }> = [];
  let seed = 17;
  const rnd = (): number => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 220; i++) {
    out.push({
      x: rnd() * 1920,
      y: rnd() * 1080,
      r: rnd() * 1.4 + 0.3,
      o: rnd() * 0.55 + 0.2,
    });
  }
  return out;
})();

interface Props {
  /** Densità della bruma scura sopra le stelle (0..1). Default 0.35. */
  dim?: number;
}

export function StarrySkyBackdrop({ dim = 0.35 }: Props = {}): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        borderRadius: "inherit",
      }}
    >
      <defs>
        <linearGradient id="ssb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#06090a" />
          <stop offset="55%" stopColor="#0e1922" />
          <stop offset="100%" stopColor="#152433" />
        </linearGradient>
        <radialGradient id="ssb-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5e4b8" stopOpacity={0.55} />
          <stop offset="40%" stopColor="#f5e4b8" stopOpacity={0.18} />
          <stop offset="100%" stopColor="#f5e4b8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1920} height={1080} fill="url(#ssb-sky)" />

      {/* moon */}
      <g>
        <circle cx={1680} cy={210} r={120} fill="url(#ssb-moon-glow)" />
        <circle cx={1680} cy={210} r={36} fill="#f0e2bf" opacity={0.85} />
        <circle cx={1672} cy={204} r={3} fill="#cfc3a3" opacity={0.5} />
        <circle cx={1686} cy={218} r={4} fill="#cfc3a3" opacity={0.5} />
        <circle cx={1676} cy={222} r={2} fill="#cfc3a3" opacity={0.5} />
      </g>

      {/* stars */}
      {SKY_STARS.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#e4dccb"
          opacity={s.o}
        />
      ))}

      {/* horizon haze */}
      <ellipse
        cx={960}
        cy={1080}
        rx={1500}
        ry={140}
        fill="#1f2f3e"
        opacity={0.45}
      />

      {/* bruma per leggibilità */}
      <rect x={0} y={0} width={1920} height={1080} fill="#06090a" opacity={dim} />
    </svg>
  );
}
