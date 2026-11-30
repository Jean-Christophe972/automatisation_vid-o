import rough from "roughjs";
import type { Options } from "roughjs/bin/core";
import { rand } from "./animate";
import type { Expression } from "./expressions";
import { capShapes, Face } from "./Face";
import type { Proportions, Pt, Skeleton } from "./skeleton";
import type { Theme } from "../styles/theme";

// Un « habillage » dessine le même squelette dans un style donné, en coordonnées locales (hanche en 0, 0).
export type SkinProps = {
  s: Skeleton;
  pr: Proportions;
  expr: Expression;
  theme: Theme;
  frame: number;
  blink: boolean;
  talk?: number;
  draw?: number; // tableau blanc : progression du tracé 0..1
};

const Head: React.FC<SkinProps & { children?: React.ReactNode; capFill?: React.ReactNode }> = ({
  s, pr, expr, theme, frame, blink, talk, children,
}) => (
  <g transform={`translate(${s.head.x} ${s.head.y}) rotate(${s.headAngle})`}>
    {children}
    <Face R={pr.headR} expr={expr} ink={theme.ink} inkW={theme.inkW} blink={blink} frame={frame} talk={talk} />
  </g>
);

// Bras avant levé (coude au-dessus de l'épaule) : dessiné derrière la tête pour ne pas cacher le visage.
const frontArmBehind = (s: Skeleton) => s.elbowF.y < s.shoulder.y - 8;

const mix = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/* ------------------------------ Stick Figure Story ------------------------------ */
// Cartoon coloré : membres épais à bouts ronds, t-shirt, grosse tête blanche, casquette orange.

export const StickSkin: React.FC<SkinProps> = (p) => {
  const { s, pr, theme } = p;
  const W = pr.limbW;
  const seg = (a: Pt, b: Pt, w = W, c = theme.limb) => (
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w} strokeLinecap="round" />
  );
  const arm = (sh: Pt, el: Pt, ha: Pt) => (
    <g>
      {seg(sh, el)}
      {seg(el, ha)}
      {seg(sh, mix(sh, el, 0.5), W * 2.1, theme.shirt)}
      <circle cx={ha.x} cy={ha.y} r={W * 0.85} fill={theme.limb} />
    </g>
  );
  const leg = (k: Pt, a: Pt, t: Pt) => (
    <g>
      {seg(s.hip, k)}
      {seg(k, a)}
      {seg(a, t, W * 1.35)}
    </g>
  );
  const top = mix(s.hip, s.neck, 0.92);
  const cap = capShapes(pr.headR);
  return (
    <g>
      {arm(s.shoulder, s.elbowB, s.handB)}
      {leg(s.kneeB, s.ankleB, s.toeB)}
      {leg(s.kneeF, s.ankleF, s.toeF)}
      {seg(top, s.hip, 60, theme.shirt)}
      <circle cx={mix(s.hip, s.neck, 0.62).x + 9} cy={mix(s.hip, s.neck, 0.62).y} r={7} fill={theme.cap} />
      {frontArmBehind(s) && arm(s.shoulder, s.elbowF, s.handF)}
      <Head {...p}>
        <circle r={pr.headR} fill={theme.headFill} stroke={theme.ink} strokeWidth={theme.inkW} />
        <path d={cap.dome} fill={theme.cap} stroke={theme.ink} strokeWidth={theme.inkW} strokeLinejoin="round" />
        <path d={cap.band} fill="none" stroke={theme.capDark} strokeWidth={theme.inkW * 1.4} />
        <path d={cap.brim} fill={theme.capDark} stroke={theme.ink} strokeWidth={theme.inkW} strokeLinejoin="round" />
        <circle {...cap.button} fill={theme.capDark} stroke={theme.ink} strokeWidth={theme.inkW * 0.7} />
      </Head>
      {!frontArmBehind(s) && arm(s.shoulder, s.elbowF, s.handF)}
    </g>
  );
};

/* ------------------------------ Whiteboard Explainer ------------------------------ */
// Marqueur noir sur tableau blanc : traits tremblés (roughjs), hachures, tracé progressif.

const gen = rough.generator();

const RoughPaths: React.FC<{ drawables: ReturnType<typeof gen.line>[]; draw: number }> = ({ drawables, draw }) => (
  <g>
    {drawables.flatMap((d, i) =>
      gen.toPaths(d).map((pi, j) => (
        <path
          key={`${i}-${j}`}
          d={pi.d}
          fill={pi.fill ?? "none"}
          stroke={pi.stroke === "none" ? undefined : pi.stroke}
          strokeWidth={pi.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={draw < 1 ? 1 : undefined}
          strokeDasharray={draw < 1 ? 1 : undefined}
          strokeDashoffset={draw < 1 ? 1 - draw : undefined}
          fillOpacity={draw < 1 ? draw : 1}
        />
      )),
    )}
  </g>
);

export const WhiteboardSkin: React.FC<SkinProps> = (p) => {
  const { s, pr, theme, frame, draw = 1 } = p;
  const seed = 1 + Math.floor(frame / 5); // les traits « bouillonnent » toutes les 5 images
  const o = (k: number, extra: Options = {}): Options => ({
    seed: seed * 10 + k,
    stroke: theme.ink,
    strokeWidth: 9,
    roughness: 0.9,
    bowing: 0.8,
    ...extra,
  });
  const line = (a: Pt, b: Pt, k: number, w = 10) => gen.line(a.x, a.y, b.x, b.y, o(k, { strokeWidth: w }));
  const top = mix(s.hip, s.neck, 0.92);
  const nx = -Math.cos((s.torsoAngle * Math.PI) / 180);
  const ny = -Math.sin((s.torsoAngle * Math.PI) / 180);
  const shirt = gen.polygon(
    [
      [top.x + nx * 30, top.y + ny * 30],
      [top.x - nx * 30, top.y - ny * 30],
      [s.hip.x - nx * 27, s.hip.y - ny * 27],
      [s.hip.x + nx * 27, s.hip.y + ny * 27],
    ],
    o(40, { fill: theme.ink, fillStyle: "cross-hatch", hachureGap: 9, fillWeight: 3, strokeWidth: 6 }),
  );
  const back = [line(s.shoulder, s.elbowB, 1), line(s.elbowB, s.handB, 2), line(s.hip, s.kneeB, 3), line(s.kneeB, s.ankleB, 4), line(s.ankleB, s.toeB, 5, 13)];
  const front = [line(s.hip, s.kneeF, 6), line(s.kneeF, s.ankleF, 7), line(s.ankleF, s.toeF, 8, 13)];
  const armF = [line(s.shoulder, s.elbowF, 9), line(s.elbowF, s.handF, 10)];
  const hands = [
    gen.circle(s.handB.x, s.handB.y, pr.limbW * 1.5, o(11, { fill: theme.ink, fillStyle: "solid", strokeWidth: 4 })),
    gen.circle(s.handF.x, s.handF.y, pr.limbW * 1.5, o(12, { fill: theme.ink, fillStyle: "solid", strokeWidth: 4 })),
  ];
  const R = pr.headR;
  const cap = capShapes(R);
  const head = [
    gen.circle(0, 0, R * 2, o(20, { fill: theme.headFill, fillStyle: "solid", strokeWidth: 7 })),
    gen.path(cap.dome, o(21, { fill: theme.cap, fillStyle: "hachure", hachureGap: 7, fillWeight: 4, hachureAngle: -30, strokeWidth: 7 })),
    gen.path(cap.brim, o(22, { fill: theme.capDark, fillStyle: "solid", strokeWidth: 7 })),
  ];
  return (
    <g>
      <RoughPaths drawables={[...back, hands[0]]} draw={draw} />
      <RoughPaths drawables={[...front, shirt]} draw={draw} />
      {frontArmBehind(s) && <RoughPaths drawables={[...armF, hands[1]]} draw={draw} />}
      <g transform={`translate(${s.head.x} ${s.head.y}) rotate(${s.headAngle})`}>
        <RoughPaths drawables={head} draw={draw} />
        <g opacity={Math.min(1, draw * 1.5)}>
          <Face R={R} expr={p.expr} ink={theme.ink} inkW={theme.inkW} blink={p.blink} frame={frame} talk={p.talk} />
        </g>
      </g>
      {!frontArmBehind(s) && <RoughPaths drawables={[...armF, hands[1]]} draw={draw} />}
    </g>
  );
};

/* ------------------------------ Paper Cut-out ------------------------------ */
// Papier découpé : pièces pleines texturées, attaches parisiennes aux articulations, ombre portée,
// légère vibration de chaque pièce (animation image par image).

export const PaperSkin: React.FC<SkinProps> = (p) => {
  const { s, pr, theme, frame } = p;
  const W = pr.limbW * 1.3;
  const step = Math.floor(frame / 2);
  const jit = (k: number) => (rand(step * 31 + k) - 0.5) * 2.2;
  const piece = (a: Pt, b: Pt, k: number, w = W, c = theme.limb) => (
    <g transform={`rotate(${jit(k)} ${a.x} ${a.y})`}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#00000055" strokeWidth={w + 5} strokeLinecap="round" />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w} strokeLinecap="round" />
    </g>
  );
  const brad = (q: Pt) => (
    <g>
      <circle cx={q.x} cy={q.y} r={4.5} fill="#C9B27A" stroke="#7A6535" strokeWidth={1.5} />
      <circle cx={q.x - 1.2} cy={q.y - 1.2} r={1.5} fill="#F4E6BC" />
    </g>
  );
  const top = mix(s.hip, s.neck, 0.95);
  const a = (s.torsoAngle * Math.PI) / 180;
  const nx = Math.cos(a);
  const ny = Math.sin(a);
  const shirt = [
    [top.x - nx * 34, top.y - ny * 34],
    [top.x + nx * 34, top.y + ny * 34],
    [s.hip.x + nx * 30, s.hip.y + ny * 30],
    [s.hip.x - nx * 30, s.hip.y - ny * 30],
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(" ");
  const R = pr.headR;
  const cap = capShapes(R);
  const frontArm = (
    <g>
      {piece(s.shoulder, s.elbowF, 11)}
      {piece(s.elbowF, s.handF, 12)}
      <circle cx={s.handF.x} cy={s.handF.y} r={W * 0.7} fill={theme.limb} />
      {brad(s.elbowF)}
      {brad(s.shoulder)}
    </g>
  );
  return (
    <g filter="url(#paperShadow)">
      <g filter="url(#paperTex)">
        {piece(s.shoulder, s.elbowB, 1)}
        {piece(s.elbowB, s.handB, 2)}
        <circle cx={s.handB.x} cy={s.handB.y} r={W * 0.7} fill={theme.limb} />
        {piece(s.hip, s.kneeB, 3)}
        {piece(s.kneeB, s.ankleB, 4)}
        {piece(s.ankleB, s.toeB, 5, W * 1.25)}
        {piece(s.hip, s.kneeF, 6)}
        {piece(s.kneeF, s.ankleF, 7)}
        {piece(s.ankleF, s.toeF, 8, W * 1.25)}
        <polygon points={shirt} fill={theme.shirt} stroke="#00000066" strokeWidth={3} strokeLinejoin="round" transform={`rotate(${jit(9) * 0.5} ${s.hip.x} ${s.hip.y})`} />
        {[s.elbowB, s.kneeB, s.kneeF, s.ankleB, s.ankleF, s.hip].map((q, i) => (
          <g key={i}>{brad(q)}</g>
        ))}
        {frontArmBehind(s) && frontArm}
        <g transform={`translate(${s.head.x} ${s.head.y}) rotate(${s.headAngle + jit(10) * 0.6})`}>
          <circle r={R} fill={theme.headFill} stroke="#00000055" strokeWidth={4} />
          <path d={cap.dome} fill={theme.cap} stroke="#00000055" strokeWidth={4} />
          <path d={cap.band} fill="none" stroke={theme.capDark} strokeWidth={6} />
          <path d={cap.brim} fill={theme.capDark} stroke="#00000055" strokeWidth={4} />
          <circle {...cap.button} fill={theme.capDark} />
          <Face R={R} expr={p.expr} ink={theme.ink} inkW={theme.inkW + 1} blink={p.blink} frame={frame} talk={p.talk} />
        </g>
        {!frontArmBehind(s) && frontArm}
      </g>
    </g>
  );
};
