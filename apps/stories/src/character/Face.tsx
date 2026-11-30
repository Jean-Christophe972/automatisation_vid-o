import type { Expression } from "./expressions";

// Visage et casquette en coordonnées « tête » : centre (0, 0), rayon R, personnage tourné vers la droite.
type FaceProps = {
  R: number;
  expr: Expression;
  ink: string;
  inkW: number;
  blink: boolean;
  frame: number;
  talk?: number; // ouverture de bouche 0..1 quand il parle
};

export const Face: React.FC<FaceProps> = ({ R, expr, ink, inkW, blink, frame, talk = 0 }) => {
  const fx = 0.2 * R;
  const eyes = [
    { x: fx - 0.27 * R, y: 0.06 * R, k: 0.86, inner: 1 },
    { x: fx + 0.3 * R, y: 0.06 * R, k: 1, inner: -1 },
  ];
  const look = expr.look ?? { x: 0, y: 0 };
  const eyeState = blink && (expr.eyes === "open" || expr.eyes === "wide") ? "closed" : expr.eyes;
  const sw = inkW * 0.9;

  const eye = (e: (typeof eyes)[number], i: number) => {
    const rx = (eyeState === "wide" ? 0.2 : 0.17) * R * e.k;
    const ry = (eyeState === "wide" ? 0.27 : 0.23) * R;
    if (eyeState === "happy") {
      return (
        <path key={i} d={`M ${e.x - rx} ${e.y + 0.06 * R} Q ${e.x} ${e.y - 0.3 * R} ${e.x + rx} ${e.y + 0.06 * R}`}
          fill="none" stroke={ink} strokeWidth={sw * 1.3} strokeLinecap="round" />
      );
    }
    if (eyeState === "closed") {
      return (
        <path key={i} d={`M ${e.x - rx} ${e.y} Q ${e.x} ${e.y + 0.1 * R} ${e.x + rx} ${e.y}`}
          fill="none" stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
      );
    }
    const pr = (eyeState === "wide" ? 0.075 : 0.1) * R;
    const px = e.x + look.x * (rx - pr) * 0.6;
    const py = e.y + look.y * (ry - pr) * 0.6;
    return (
      <g key={i}>
        <ellipse cx={e.x} cy={e.y} rx={rx} ry={ry} fill="#FFFFFF" stroke={ink} strokeWidth={sw * 0.8} />
        <circle cx={px} cy={py} r={pr} fill={ink} />
        <circle cx={px + pr * 0.35} cy={py - pr * 0.4} r={pr * 0.32} fill="#FFFFFF" />
      </g>
    );
  };

  const brow = (e: (typeof eyes)[number], i: number) => {
    if (expr.brows === "none") return null;
    const w = 0.15 * R;
    const y = e.y - (expr.brows === "raised" ? 0.36 : 0.3) * R;
    const inner = e.inner; // +1 : le bord intérieur est à droite
    let d: string;
    if (expr.brows === "worried") {
      d = `M ${e.x - w * inner} ${y + 0.04 * R} L ${e.x + w * inner} ${y - 0.08 * R}`;
    } else if (expr.brows === "angry") {
      d = `M ${e.x - w * inner} ${y - 0.06 * R} L ${e.x + w * inner} ${y + 0.06 * R}`;
    } else if (expr.brows === "raised") {
      d = `M ${e.x - w} ${y + 0.03 * R} Q ${e.x} ${y - 0.07 * R} ${e.x + w} ${y + 0.03 * R}`;
    } else {
      d = `M ${e.x - w} ${y} L ${e.x + w} ${y}`;
    }
    return <path key={`b${i}`} d={d} fill="none" stroke={ink} strokeWidth={sw * 1.3} strokeLinecap="round" />;
  };

  const mx = fx + 0.03 * R;
  const my = 0.5 * R;
  const w = 0.38 * R;
  let mouth: React.ReactNode;
  const m = talk > 0.05 ? "open" : expr.mouth;
  switch (m) {
    case "grin":
      mouth = (
        <g>
          <path d={`M ${mx - w / 2} ${my - 0.04 * R} Q ${mx} ${my + 0.4 * R} ${mx + w / 2} ${my - 0.04 * R} Z`}
            fill="#7A1F2B" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <path d={`M ${mx - w * 0.22} ${my + 0.13 * R} Q ${mx} ${my + 0.06 * R} ${mx + w * 0.22} ${my + 0.13 * R} Q ${mx} ${my + 0.2 * R} ${mx - w * 0.22} ${my + 0.13 * R}`}
            fill="#F27A8A" />
        </g>
      );
      break;
    case "open":
      mouth = <ellipse cx={mx} cy={my + 0.04 * R} rx={0.13 * R} ry={0.04 * R + 0.1 * R * Math.max(talk, 0.6)} fill="#7A1F2B" stroke={ink} strokeWidth={sw} />;
      break;
    case "o":
      mouth = <ellipse cx={mx} cy={my + 0.06 * R} rx={0.09 * R} ry={0.13 * R} fill="#7A1F2B" stroke={ink} strokeWidth={sw} />;
      break;
    case "frown":
      mouth = <path d={`M ${mx - w / 2} ${my + 0.08 * R} Q ${mx} ${my - 0.1 * R} ${mx + w / 2} ${my + 0.08 * R}`} fill="none" stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />;
      break;
    case "wavy": {
      const s = w / 4;
      mouth = <path d={`M ${mx - w / 2} ${my} q ${s / 2} ${-0.07 * R} ${s} 0 t ${s} 0 t ${s} 0 t ${s} 0`} fill="none" stroke={ink} strokeWidth={sw * 1.1} strokeLinecap="round" />;
      break;
    }
    case "flat":
      mouth = <path d={`M ${mx - w * 0.35} ${my} L ${mx + w * 0.35} ${my}`} stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />;
      break;
    default:
      mouth = <path d={`M ${mx - w / 2} ${my} Q ${mx} ${my + 0.16 * R} ${mx + w / 2} ${my}`} fill="none" stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />;
  }

  const drop = (frame % 40) / 40;
  return (
    <g>
      {expr.blush && eyes.map((e, i) => (
        <ellipse key={`r${i}`} cx={e.x - 0.02 * R} cy={e.y + 0.3 * R} rx={0.11 * R} ry={0.06 * R} fill="#FF8FA3" opacity={0.6} />
      ))}
      {eyes.map(eye)}
      {eyes.map(brow)}
      {mouth}
      {expr.sweat && (
        <path
          transform={`translate(${0.88 * R} ${-0.35 * R + drop * 0.25 * R})`}
          d={`M 0 ${-0.16 * R} Q ${0.09 * R} 0 0 ${0.05 * R} Q ${-0.09 * R} 0 0 ${-0.16 * R} Z`}
          fill="#8FD3FF" stroke={ink} strokeWidth={sw * 0.6} opacity={1 - drop * 0.5}
        />
      )}
    </g>
  );
};

// Formes de la casquette orange (signature de la mascotte), en coordonnées « tête ».
export const capShapes = (R: number) => ({
  dome: `M ${-1.0 * R} ${-0.36 * R} A ${1.03 * R} ${1.03 * R} 0 0 1 ${1.0 * R} ${-0.36 * R} Z`,
  brim: `M ${0.4 * R} ${-0.5 * R} Q ${1.2 * R} ${-0.62 * R} ${1.6 * R} ${-0.34 * R} Q ${1.12 * R} ${-0.25 * R} ${0.4 * R} ${-0.32 * R} Z`,
  button: { cx: 0, cy: -1.04 * R, r: 0.09 * R },
  band: `M ${-0.96 * R} ${-0.44 * R} Q 0 ${-0.54 * R} ${0.96 * R} ${-0.44 * R}`,
});
