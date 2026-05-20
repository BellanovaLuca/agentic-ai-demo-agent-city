export const AGENT_WIDTH = 30;
export const AGENT_HEIGHT = 60;

// Palette caldo-editoriale: si stacca bene contro la silhouette nera della città
// mantenendo il mood serale del design.
const AGENT_COAT = "#d97a3a";          // trench coat rust orange
const AGENT_COAT_DARK = "#a4561f";     // ombra del coat
const AGENT_COAT_HI = "rgba(255,225,180,0.30)"; // lapel highlight
const AGENT_PANTS = "#2d3654";         // pants dark navy
const AGENT_PANTS_DARK = "#1d2540";    // shadow pants
const AGENT_SHOE = "#16110b";          // shoes dark brown
const AGENT_FACE = "#e6c39a";          // skin tone warm peach
const AGENT_HAT = "#2a1810";           // fedora dark brown
const AGENT_HATBAND = "#d4a574";       // hat band gold
const AGENT_BRIEFCASE = "#b88440";     // briefcase amber
const AGENT_BRIEFCASE_DARK = "#7a5523";// briefcase shadow
const AGENT_BELT = "rgba(255,235,210,0.4)";

interface Props {
  /** Posizione orizzontale ai piedi dell'agente (centro). */
  x: number;
  /** Posizione verticale ai piedi dell'agente (suolo). */
  y: number;
  /** 1 = guarda a destra, -1 = guarda a sinistra. */
  facing?: 1 | -1;
  walking?: boolean;
}

/**
 * Personaggio in fedora + trench coat + valigetta — versione colorata.
 * L'origine (0,0) è ai piedi.
 */
export function AgentWalker({
  x,
  y,
  facing = 1,
  walking = false,
}: Props): JSX.Element {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g transform={`scale(${facing}, 1)`}>
        <g className={walking ? "agent walking" : "agent"}>
          {/* shadow */}
          <ellipse
            cx={0}
            cy={0.5}
            rx={12}
            ry={2.4}
            fill="black"
            opacity={0.55}
            style={{ filter: "blur(1.2px)" }}
          />

          {/* legs (pants) */}
          <g className="leg leg-back">
            <rect x={-2.2} y={-16} width={3.6} height={16} fill={AGENT_PANTS_DARK} />
            <rect x={-3} y={-1.5} width={5} height={2.5} fill={AGENT_SHOE} />
          </g>
          <g className="leg leg-front">
            <rect x={-1.4} y={-16} width={3.6} height={16} fill={AGENT_PANTS} />
            <rect x={-2} y={-1.5} width={5} height={2.5} fill={AGENT_SHOE} />
          </g>

          {/* coat body — trapezoid */}
          <path
            d="M -7.5 -40 L 7.5 -40 L 9 -14 L -9 -14 Z"
            fill={AGENT_COAT}
            stroke={AGENT_COAT_DARK}
            strokeWidth={0.6}
          />
          {/* coat shadow side */}
          <path
            d="M -9 -14 L -7.5 -40 L -1 -40 L -1 -14 Z"
            fill={AGENT_COAT_DARK}
            opacity={0.45}
          />
          {/* lapel highlight */}
          <path d="M 0 -39 L -1.6 -22 L 0 -16 L 1.6 -22 Z" fill={AGENT_COAT_HI} />
          {/* belt */}
          <line
            x1={-8.6}
            y1={-22}
            x2={8.6}
            y2={-22}
            stroke={AGENT_BELT}
            strokeWidth={0.7}
          />

          {/* trailing arm with briefcase */}
          <g className="arm-briefcase">
            <rect
              x={-10.5}
              y={-37}
              width={2.4}
              height={16}
              fill={AGENT_COAT}
              stroke={AGENT_COAT_DARK}
              strokeWidth={0.4}
            />
            <rect
              x={-13.8}
              y={-22}
              width={8.4}
              height={6.4}
              fill={AGENT_BRIEFCASE}
              stroke={AGENT_BRIEFCASE_DARK}
              strokeWidth={0.7}
              rx={0.6}
            />
            <rect
              x={-11.2}
              y={-24}
              width={3.2}
              height={2.2}
              fill="none"
              stroke={AGENT_BRIEFCASE_DARK}
              strokeWidth={0.7}
              rx={0.4}
            />
          </g>

          {/* leading arm */}
          <g className="arm-free">
            <rect
              x={6.5}
              y={-37}
              width={2.4}
              height={14}
              fill={AGENT_COAT}
              stroke={AGENT_COAT_DARK}
              strokeWidth={0.4}
            />
          </g>

          {/* head (face) */}
          <circle cx={0} cy={-44} r={4.2} fill={AGENT_FACE} stroke="#7a5530" strokeWidth={0.4} />
          {/* eye */}
          <circle cx={1.6} cy={-44.5} r={0.6} fill="#1a0e08" />

          {/* fedora */}
          <rect x={-8.4} y={-48.6} width={16.8} height={1.8} fill={AGENT_HAT} />
          <path
            d="M -5.5 -55 L 5.5 -55 L 6 -48.6 L -6 -48.6 Z"
            fill={AGENT_HAT}
          />
          {/* hatband — gold */}
          <rect x={-6} y={-50.4} width={12} height={1.1} fill={AGENT_HATBAND} />
        </g>
      </g>

      <style>{`
        .agent.walking { animation: agent-bob 0.5s ease-in-out infinite; }
        .agent.walking .leg-back  { animation: leg-back  0.5s linear infinite; transform-origin: 0 -14px; }
        .agent.walking .leg-front { animation: leg-front 0.5s linear infinite; transform-origin: 0 -14px; }
        .agent.walking .arm-free       { animation: arm-free      0.5s linear infinite; transform-origin: 7px -36px; }
        .agent.walking .arm-briefcase  { animation: arm-briefcase 0.5s linear infinite; transform-origin: -9px -36px; }
        @keyframes agent-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-1.2px); }
        }
        @keyframes leg-back {
          0%   { transform: rotate(20deg); }
          50%  { transform: rotate(-20deg); }
          100% { transform: rotate(20deg); }
        }
        @keyframes leg-front {
          0%   { transform: rotate(-20deg); }
          50%  { transform: rotate(20deg); }
          100% { transform: rotate(-20deg); }
        }
        @keyframes arm-free {
          0%   { transform: rotate(-15deg); }
          50%  { transform: rotate(15deg);  }
          100% { transform: rotate(-15deg); }
        }
        @keyframes arm-briefcase {
          0%   { transform: rotate(8deg) translateY(0); }
          50%  { transform: rotate(-8deg) translateY(0.6px); }
          100% { transform: rotate(8deg) translateY(0); }
        }
      `}</style>
    </g>
  );
}
