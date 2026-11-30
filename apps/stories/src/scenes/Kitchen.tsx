import rough from "roughjs";
import type { Options } from "roughjs/bin/core";
import type { Theme } from "../styles/theme";

// Décor provisoire « coin cuisine », dessiné en vecteurs dans chaque style.
// La vraie bibliothèque de décors (générés une fois par IA) arrive à l'étape 3.
export const GROUND_Y = 1450;
export const COUNTER = { x: 610, top: 1100, w: 470 };

const gen = rough.generator();

export const Kitchen: React.FC<{ theme: Theme; frame: number; draw?: number }> = ({ theme, frame, draw = 1 }) => {
  if (theme.id === "whiteboard") return <KitchenBoard theme={theme} frame={frame} draw={draw} />;
  const paper = theme.id === "paper";
  const ol = paper ? { stroke: "#00000033", strokeWidth: 3 } : { stroke: theme.ink, strokeWidth: 6 };
  const piece = paper ? { filter: "url(#paperTex)" } : {};
  const shadow = paper ? { filter: "url(#paperShadow)" } : {};
  const c = COUNTER;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill={theme.wall} {...piece} />
      {/* Frise murale */}
      <rect x={0} y={1000} width={1080} height={22} fill={theme.wallDark} {...piece} />
      {/* Fenêtre */}
      <g {...shadow}>
        <g {...piece}>
          <rect x={600} y={600} width={380} height={300} rx={paper ? 6 : 18} fill={theme.sky} {...ol} />
          <circle cx={900} cy={680} r={42} fill="#FFF3A6" />
          <path d="M 640 860 Q 700 800 760 860 Q 820 790 900 860 L 960 860 L 960 880 L 620 880 Z" fill="#7CCB6B" />
          <line x1={790} y1={600} x2={790} y2={900} {...ol} stroke={paper ? "#FFFFFF" : theme.ink} strokeWidth={14} />
          <line x1={600} y1={750} x2={980} y2={750} {...ol} stroke={paper ? "#FFFFFF" : theme.ink} strokeWidth={14} />
        </g>
      </g>
      {/* Horloge */}
      <g {...shadow}>
        <g {...piece}>
          <circle cx={150} cy={650} r={62} fill="#FFFFFF" {...ol} />
          <line x1={150} y1={650} x2={150} y2={608} stroke={theme.ink} strokeWidth={7} strokeLinecap="round" />
          <line x1={150} y1={650} x2={182} y2={664} stroke={theme.ink} strokeWidth={7} strokeLinecap="round" />
        </g>
      </g>
      {/* Sol */}
      <rect x={0} y={GROUND_Y} width={1080} height={1920 - GROUND_Y} fill={theme.floor} {...piece} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={i * 270 - 60} y1={1920} x2={i * 230 + 40} y2={GROUND_Y} stroke={theme.floorDark} strokeWidth={5} />
      ))}
      <line x1={0} y1={GROUND_Y} x2={1080} y2={GROUND_Y} stroke={paper ? theme.floorDark : theme.ink} strokeWidth={paper ? 6 : 7} />
      {/* Plan de travail */}
      <g {...shadow}>
        <g {...piece}>
          <rect x={c.x} y={c.top + 30} width={c.w + 20} height={GROUND_Y - c.top - 30} fill={theme.counter} {...ol} />
          <rect x={c.x - 20} y={c.top} width={c.w + 40} height={34} rx={paper ? 3 : 10} fill={theme.counterDark} {...ol} />
          <rect x={c.x + 30} y={c.top + 70} width={190} height={250} rx={paper ? 3 : 12} fill={theme.counter} {...ol} />
          <rect x={c.x + 250} y={c.top + 70} width={190} height={250} rx={paper ? 3 : 12} fill={theme.counter} {...ol} />
          <circle cx={c.x + 195} cy={c.top + 195} r={11} fill={theme.counterDark} />
          <circle cx={c.x + 275} cy={c.top + 195} r={11} fill={theme.counterDark} />
        </g>
      </g>
    </g>
  );
};

const KitchenBoard: React.FC<{ theme: Theme; frame: number; draw: number }> = ({ theme, frame, draw }) => {
  const seed = 100 + Math.floor(frame / 8);
  const o = (k: number, extra: Options = {}): Options => ({ seed: seed + k, stroke: theme.ink, strokeWidth: 5, roughness: 1, ...extra });
  const c = COUNTER;
  const items = [
    gen.rectangle(600, 600, 380, 300, o(1, { fill: theme.sky, fillStyle: "hachure", hachureGap: 14, fillWeight: 3, hachureAngle: -40 })),
    gen.line(790, 600, 790, 900, o(2)),
    gen.line(600, 750, 980, 750, o(3)),
    gen.circle(900, 680, 84, o(4, { fill: "#FFC21A", fillStyle: "solid" })),
    gen.circle(150, 650, 124, o(5)),
    gen.line(150, 650, 150, 608, o(6, { strokeWidth: 6 })),
    gen.line(150, 650, 182, 664, o(7, { strokeWidth: 6 })),
    gen.line(0, GROUND_Y, 1080, GROUND_Y, o(8, { strokeWidth: 6 })),
    gen.rectangle(c.x - 20, c.top, c.w + 40, 34, o(9, { fill: "#BDBDBD", fillStyle: "hachure", hachureGap: 8 })),
    gen.rectangle(c.x, c.top + 34, c.w + 20, GROUND_Y - c.top - 34, o(10)),
    gen.rectangle(c.x + 30, c.top + 70, 190, 250, o(11)),
    gen.rectangle(c.x + 250, c.top + 70, 190, 250, o(12)),
    gen.circle(c.x + 195, c.top + 195, 20, o(13, { fill: theme.ink, fillStyle: "solid" })),
    gen.circle(c.x + 275, c.top + 195, 20, o(14, { fill: theme.ink, fillStyle: "solid" })),
  ];
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#FFFFFF" />
      <rect x={0} y={0} width={1080} height={1920} filter="url(#boardTex)" />
      {/* Plan de travail opaque pour cacher le sol derrière */}
      <rect x={c.x} y={c.top + 34} width={c.w + 20} height={GROUND_Y - c.top - 34} fill="#FFFFFF" />
      {items.flatMap((d, i) =>
        gen.toPaths(d).map((p, j) => (
          <path key={`${i}-${j}`} d={p.d} fill={p.fill ?? "none"} stroke={p.stroke === "none" ? undefined : p.stroke}
            strokeWidth={p.strokeWidth} strokeLinecap="round" pathLength={draw < 1 ? 1 : undefined}
            strokeDasharray={draw < 1 ? 1 : undefined} strokeDashoffset={draw < 1 ? 1 - draw : undefined}
            fillOpacity={draw < 1 ? draw : 1} />
        )),
      )}
    </g>
  );
};
