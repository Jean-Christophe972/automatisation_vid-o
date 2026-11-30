import { rand } from "../character/animate";
import type { Theme } from "../styles/theme";

// Objets de la scène test. (x, y) = point de contact avec la main ; les objets reposent dessous.
const outline = (t: Theme) => (t.id === "paper" ? { stroke: "#00000044", strokeWidth: 3 } : { stroke: t.ink, strokeWidth: t.inkW });
const paperFx = (t: Theme) => (t.id === "paper" ? { filter: "url(#paperShadow)" } : {});

export const Mug: React.FC<{ x: number; base: number; theme: Theme; frame: number }> = ({ x, base, theme, frame }) => {
  const o = outline(theme);
  return (
    <g {...paperFx(theme)}>
      {[0, 1].map((i) => (
        <path key={i} d={`M ${x - 18 + i * 30} ${base - 100} q 12 -18 0 -36 q -12 -18 0 -36`} fill="none"
          stroke={theme.id === "whiteboard" ? theme.ink : "#FFFFFFCC"} strokeWidth={6} strokeLinecap="round"
          opacity={0.5 + 0.4 * Math.sin(frame / 6 + i)} />
      ))}
      <path d={`M ${x + 30} ${base - 70} q 34 0 34 24 q 0 24 -34 24`} fill="none" {...o} strokeWidth={12} stroke={theme.id === "paper" ? "#E8E2D4" : theme.ink} />
      <rect x={x - 42} y={base - 88} width={78} height={88} rx={12} fill={theme.id === "whiteboard" ? "#FFFFFF" : "#F4F1EA"} {...o} />
      <rect x={x - 42} y={base - 60} width={78} height={18} fill={theme.cap} opacity={0.9} />
    </g>
  );
};

export const Toast: React.FC<{ x: number; base: number; theme: Theme; gold: number }> = ({ x, base, theme, gold }) => {
  const o = outline(theme);
  const lerp = (a: string, b: string, t: number) => {
    const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16));
    const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
  };
  const crust = lerp(theme.toast.slice(1), theme.goldDark === "#1C1C1C" ? "D9A400" : theme.goldDark.slice(1), gold);
  const crumb = lerp("F2D7A6", theme.gold.slice(1), gold);
  return (
    <g {...paperFx(theme)}>
      <ellipse cx={x} cy={base - 6} rx={78} ry={14} fill="#FFFFFF" {...o} />
      <path d={`M ${x - 46} ${base - 14} L ${x - 46} ${base - 80} Q ${x - 60} ${base - 120} ${x - 20} ${base - 124} Q ${x} ${base - 140} ${x + 20} ${base - 124} Q ${x + 60} ${base - 120} ${x + 46} ${base - 80} L ${x + 46} ${base - 14} Z`}
        fill={crust} {...o} />
      <path d={`M ${x - 34} ${base - 22} L ${x - 34} ${base - 82} Q ${x - 44} ${base - 108} ${x - 14} ${base - 110} Q ${x} ${base - 122} ${x + 14} ${base - 110} Q ${x + 44} ${base - 108} ${x + 34} ${base - 82} L ${x + 34} ${base - 22} Z`}
        fill={crumb} />
      {gold > 0.5 && <path d={`M ${x - 20} ${base - 90} L ${x - 6} ${base - 104}`} stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={gold} />}
    </g>
  );
};

const Banknote: React.FC<{ theme: Theme }> = ({ theme }) => {
  const o = theme.id === "paper" ? { stroke: "#00000044", strokeWidth: 2 } : { stroke: theme.moneyDark, strokeWidth: 4 };
  return (
    <g>
      <rect x={-46} y={-24} width={92} height={48} rx={5} fill={theme.money} {...o} />
      <rect x={-36} y={-15} width={72} height={30} rx={3} fill="none" stroke={theme.id === "whiteboard" ? theme.ink : theme.moneyDark} strokeWidth={2.5} />
      <circle r={11} fill={theme.id === "whiteboard" ? "#FFFFFF" : theme.moneyDark} stroke={theme.id === "whiteboard" ? theme.ink : "none"} strokeWidth={2.5} />
      <text x={0} y={6} textAnchor="middle" fontSize={17} fontWeight={800} fill={theme.id === "whiteboard" ? theme.ink : "#FFFFFF"} fontFamily={theme.font}>€</text>
    </g>
  );
};

// Gerbe de billets qui jaillit d'un point puis retombe au sol (trajectoires déterministes).
export const MoneyBurst: React.FC<{ x: number; y: number; t: number; floor: number; theme: Theme; n?: number }> = ({
  x, y, t, floor, theme, n = 16,
}) => {
  if (t < 0) return null;
  const g = 1.15;
  return (
    <g {...paperFx(theme)}>
      {Array.from({ length: n }, (_, i) => {
        const vx = -(6 + rand(i + 1) * 16) + (i % 4 === 0 ? 14 : 0);
        const vy = -(20 + rand(i + 40) * 14);
        const fy = floor - 10 + rand(i + 80) * 40;
        // Temps d'atterrissage : y0 + vy·t + g·t²/2 = fy
        const tl = (-vy + Math.sqrt(vy * vy + 2 * g * (fy - y))) / g;
        const tt = Math.min(t, tl);
        const flutter = Math.sin(tt / 3 + i) * 10;
        const px = x + vx * tt + flutter;
        const py = y + vy * tt + (g * tt * tt) / 2;
        const rot = t < tl ? (rand(i + 7) - 0.5) * 40 * tt : (rand(i + 9) - 0.5) * 50;
        const sy = t < tl ? 0.55 + 0.45 * Math.abs(Math.cos(tt / 4 + i)) : 0.55;
        return (
          <g key={i} transform={`translate(${px} ${py}) rotate(${rot}) scale(1 ${sy})`}>
            <Banknote theme={theme} />
          </g>
        );
      })}
    </g>
  );
};

// Flash au moment du contact (cercle + rayons).
export const Flash: React.FC<{ x: number; y: number; t: number; theme: Theme }> = ({ x, y, t, theme }) => {
  if (t < 0 || t > 14) return null;
  const k = t / 14;
  const color = theme.id === "whiteboard" ? theme.gold : "#FFFFFF";
  return (
    <g opacity={1 - k}>
      <circle cx={x} cy={y} r={30 + 170 * k} fill={color} opacity={0.75} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const r1 = 60 + 140 * k;
        const r2 = r1 + 60;
        return (
          <line key={i} x1={x + Math.cos(a) * r1} y1={y + Math.sin(a) * r1} x2={x + Math.cos(a) * r2} y2={y + Math.sin(a) * r2}
            stroke={theme.id === "whiteboard" ? theme.ink : theme.gold} strokeWidth={10} strokeLinecap="round" />
        );
      })}
    </g>
  );
};

export const Sparkles: React.FC<{ x: number; y: number; t: number; theme: Theme }> = ({ x, y, t, theme }) => {
  if (t < 0 || t > 40) return null;
  return (
    <g>
      {Array.from({ length: 7 }, (_, i) => {
        const a = rand(i + 3) * Math.PI * 2;
        const d = 50 + rand(i + 5) * 90;
        const life = Math.sin(Math.min(1, Math.max(0, (t - i * 2) / 22)) * Math.PI);
        const s = 26 * life;
        const cx = x + Math.cos(a) * d;
        const cy = y + Math.sin(a) * d;
        return (
          <path key={i} d={`M ${cx} ${cy - s} Q ${cx} ${cy} ${cx + s} ${cy} Q ${cx} ${cy} ${cx} ${cy + s} Q ${cx} ${cy} ${cx - s} ${cy} Q ${cx} ${cy} ${cx} ${cy - s} Z`}
            fill={theme.gold} stroke={theme.id === "whiteboard" ? theme.ink : "none"} strokeWidth={2} />
        );
      })}
    </g>
  );
};

// Bulle de dialogue avec pointe vers (tx, ty).
export const Bubble: React.FC<{ x: number; y: number; w: number; h: number; tx: number; ty: number; text: string; theme: Theme; scale: number; fontSize?: number }> = ({
  x, y, w, h, tx, ty, text, theme, scale, fontSize = 74,
}) => {
  if (scale <= 0.01) return null;
  // La police marqueur du tableau blanc est plus large : on réduit pour rester dans la bulle.
  const fs = theme.id === "whiteboard" ? fontSize * 0.78 : fontSize;
  const o = theme.id === "paper" ? { stroke: "#00000033", strokeWidth: 3 } : { stroke: theme.ink, strokeWidth: 8 };
  const bx = x + w * 0.3;
  return (
    <g transform={`translate(${tx} ${ty}) scale(${scale}) translate(${-tx} ${-ty})`} {...paperFx(theme)}>
      <path d={`M ${bx - 30} ${y + h - 4} L ${tx} ${ty} L ${bx + 34} ${y + h - 4} Z`} fill={theme.bubble} {...o} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill={theme.bubble} {...o} />
      <rect x={bx - 26} y={y + h - 14} width={58} height={16} fill={theme.bubble} />
      <text x={x + w / 2} y={y + h / 2 + fs * 0.34} textAnchor="middle" fontSize={fs} fill={theme.ink}
        fontFamily={theme.hookFont} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
};
