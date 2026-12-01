// Poses, expressions, tenues et accessoires du personnage universel.
import { Accessory, DrawCtx, Outfit } from "./draw";
import { add, BODY, Expression, mul, Pose, rot, V } from "./rig";
import { INK } from "../ink/ink";

// ---------- expressions ----------

export const EXPRESSIONS = {
  neutre: {
    eyeMode: "open", eyeOpen: 0.7, eyeScale: 1, pupil: 1.05, look: [0, 0], lid: -4, lowerLid: 0.08,
    browY: -1.2, browTilt: -0.05, browArch: 0.12, smile: 0.26, open: 0, width: 6, round: 0, teeth: "none", tongue: false, blush: 0, mark: "none",
  },
  joie: {
    eyeMode: "happy", eyeOpen: 1, eyeScale: 1, pupil: 1, look: [0, 0], lid: 0, lowerLid: 0,
    browY: 2.4, browTilt: 0.35, browArch: 0.9, smile: 1, open: 0.78, width: 12, round: 0, teeth: "top", tongue: true, blush: 1, mark: "none",
  },
  surprise: {
    eyeMode: "open", eyeOpen: 1.2, eyeScale: 1.16, pupil: 0.62, look: [0, 0.1], lid: 0, lowerLid: 0,
    browY: 5.5, browTilt: 0.45, browArch: 1.1, smile: 0, open: 1, width: 4.6, round: 1, teeth: "none", tongue: true, blush: 0, mark: "surprise",
  },
  colere: {
    eyeMode: "open", eyeOpen: 0.62, eyeScale: 1, pupil: 0.82, look: [0, 0], lid: 24, lowerLid: 0.18,
    browY: -2.6, browTilt: -1.25, browArch: -0.2, smile: -0.45, open: 1.35, width: 11, round: 0, teeth: "both", tongue: false, blush: 0, mark: "anger",
  },
  malice: {
    eyeMode: "open", eyeOpen: 0.7, eyeScale: 1, pupil: 0.95, look: [0.15, 0], lid: 8, lowerLid: 0.15,
    browY: 1, browTilt: -0.35, browArch: 0.5, smile: 0.7, open: 0, width: 8.5, round: 0, teeth: "none", tongue: false, blush: 0, mark: "none",
  },
} satisfies Record<string, Expression>;

export type ExpressionName = keyof typeof EXPRESSIONS;

/** Mélange de deux expressions (transitions, lip-sync) */
export const mixExpr = (a: Expression, b: Expression, t: number): Expression => {
  const m = (x: number, y: number) => x + (y - x) * t;
  const pick = <K>(x: K, y: K) => (t < 0.5 ? x : y);
  return {
    eyeMode: pick(a.eyeMode, b.eyeMode),
    eyeOpen: m(a.eyeOpen, b.eyeOpen),
    eyeScale: m(a.eyeScale, b.eyeScale),
    pupil: m(a.pupil, b.pupil),
    look: [m(a.look[0], b.look[0]), m(a.look[1], b.look[1])],
    lid: m(a.lid, b.lid),
    lowerLid: m(a.lowerLid, b.lowerLid),
    browY: m(a.browY, b.browY),
    browTilt: m(a.browTilt, b.browTilt),
    browArch: m(a.browArch, b.browArch),
    smile: m(a.smile, b.smile),
    open: m(a.open, b.open),
    width: m(a.width, b.width),
    round: m(a.round, b.round),
    teeth: pick(a.teeth, b.teeth),
    tongue: pick(a.tongue, b.tongue),
    blush: m(a.blush, b.blush),
    mark: pick(a.mark, b.mark),
  };
};

// ---------- poses ----------

const STAND_LEGS = { legA: { target: [-8.5, 6] as V, bend: -1 as const }, legB: { target: [8.5, 6] as V, bend: 1 as const } };

export const POSES = {
  debout: {
    turn: 0.1, pelvis: [2.2, 59.5], torso: -2.5, head: 4, hipTilt: 7, shoulderTilt: -5,
    armA: { target: [-3.5, -41.5], bend: -1, hand: "relaxed" },
    armB: { target: [6.5, -35.5], bend: 1, hand: "relaxed", handAngle: -78 },
    // jambe d'appui (B) tendue, jambe libre (A) genou relâché, pied un peu en avant
    legA: { target: [-11.5, 7], bend: -1, foot: 6 },
    legB: { target: [7.5, 6], bend: 1 },
  },
  pointe: {
    turn: 0.05, pelvis: [0, 60], torso: -3, head: 7,
    // main gauche sur la hanche
    armA: { target: [0.5, -29], bend: -1, hand: "fist", handAngle: -10, thumb: -1 },
    // bras droit vers la caméra : raccourci, gros index pointé
    armB: { target: [33, 4], bend: -1, scale: 0.9, hand: "point", handScale: 1.3, handAngle: 4, thumb: -1 },
    legA: { target: [-10, 6], bend: -1 },
    legB: { target: [9, 6], bend: 1 },
  },
  brasCroises: {
    turn: 0.04, pelvis: [0, 60], torso: -2.5, head: -5,
    tuckB: true,
    armA: { target: [26.5, -14.5], bend: -1, hand: "hidden" },
    armB: { target: [-27, -11.5], bend: 1, hand: "hidden" },
    legA: { target: [-10.5, 6], bend: -1 },
    legB: { target: [10.5, 6], bend: 1 },
  },
  /** face caméra, bras le long du corps (état neutre après un demi-tour) */
  attente: {
    turn: 0.04, pelvis: [0, 59.5], torso: 0, head: 3,
    armA: { target: [-3, -42.3], bend: -1, hand: "relaxed" },
    armB: { target: [3, -42.3], bend: 1, hand: "relaxed" },
    legA: { target: [-9, 6], bend: -1 },
    legB: { target: [9, 6], bend: 1 },
  },
  /** surpris : recul du buste, mains ouvertes écartées */
  surpris: {
    turn: 0.02, pelvis: [0, 61], torso: -4, head: -6,
    armA: { target: [-15, -29], bend: -1, hand: "open" },
    armB: { target: [15, -29], bend: 1, hand: "open" },
    legA: { target: [-9.5, 6], bend: -1 },
    legB: { target: [9.5, 6], bend: 1 },
  },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;

/**
 * Cycle de marche (vue de trois quarts), pieds verrouillés au sol pendant l'appui.
 * phase ∈ [0, 1) ; stride = longueur d'un pas (cm). Le personnage avance vers +x (facing = +1).
 */
export const walkPose = (phase: number, facing: 1 | -1 = 1, stride = 30): Pose => {
  const p = ((phase % 1) + 1) % 1;
  // chaque pied : appui 60 % du cycle (glisse vers l'arrière à vitesse constante), vol 40 % (arc)
  const foot = (ph: number): { x: number; y: number; ang: number } => {
    const q = ((ph % 1) + 1) % 1;
    if (q < 0.6) {
      const t = q / 0.6;
      return { x: stride * (0.5 - t), y: 6, ang: t < 0.12 ? 14 * (1 - t / 0.12) : t > 0.8 ? -26 * ((t - 0.8) / 0.2) : 0 };
    }
    const t = (q - 0.6) / 0.4;
    const e = t * t * (3 - 2 * t);
    return { x: stride * (-0.5 + e), y: 6 + Math.sin(t * Math.PI) * 9 + (1 - t) * 4, ang: -26 * (1 - t) + 14 * t * t };
  };
  const fa = foot(p);
  const fb = foot(p + 0.5);
  const bob = Math.cos(p * Math.PI * 4) * 1.6;
  // le pied A est devant à la phase 0, derrière à 0,6 : balancier en cosinus
  const swing = Math.cos(p * Math.PI * 2);
  const f = facing;
  return {
    turn: 0.72 * f,
    pelvis: [0, 59 + bob],
    torso: 5 * f,
    head: -3 * f,
    // balancier : le bras A recule quand la jambe A avance (et inversement)
    armA: { target: [-f * swing * 14, -38 + Math.abs(swing) * 3.5], bend: (f === 1 ? -1 : 1) as 1 | -1, hand: "relaxed" },
    armB: { target: [f * swing * 14, -38 + Math.abs(swing) * 3.5], bend: (f === 1 ? -1 : 1) as 1 | -1, hand: "relaxed" },
    legA: { target: [f * fa.x, fa.y], bend: f, foot: fa.ang },
    legB: { target: [f * fb.x, fb.y], bend: f, foot: fb.ang },
    squash: Math.cos(p * Math.PI * 4) * 0.012,
  };
};

// ---------- tenues et accessoires (calques) ----------

export const OUTFIT_BASE: Outfit = {
  name: "sweat",
  skin: "#f4ede0",
  sweat: "#3f6f6a",
  sweatDark: "#2f5652",
  pants: "#34364b",
  shoes: "#2c2a33",
  sole: "#efe6d2",
  accessories: [],
};

const headArc = (c: DrawCtx, a0: number, a1: number, scale: number, n = 20): V[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return c.F(Math.cos(a) * BODY.headRx * scale, Math.sin(a) * BODY.headRy * scale);
  });

export const CAP = (color = "#cdb68a", dark = "#a48d62"): Accessory => ({
  name: "casquette",
  layer: "head",
  draw: (c) => {
    const { s, T } = c;
    const crown = [...headArc(c, 0.36, Math.PI - 0.36, 1.05), c.F(-BODY.headRx * 0.94, 12.5), c.F(BODY.headRx * 0.94, 12.5)];
    const pts = crown.map(T);
    s.shape(pts, { seed: `${c.seed}cap`, fill: color, noLine: true, smooth: true, cut: 0.5 });
    s.clipped(pts, () => c.shadeFill([c.F(6, 40), c.F(40, 40), c.F(40, 0), c.F(10, 0)].map(T), 0.4));
    s.outline(pts, { seed: `${c.seed}capO`, w: 4.4, smooth: true });
    // coutures
    s.stroke([c.F(0, BODY.headRy * 1.05), c.F(c.faceX * 0.5, 12)].map(T), { w: 1.8, seed: `${c.seed}capS`, opacity: 0.6 });
    s.fill(ellipse(c.F(0, BODY.headRy * 1.05 + 0.5), 2.2, 1.4).map(T), dark);
    // visière : croissant sous la calotte, décalé vers le côté où il regarde
    const vx = c.faceX * 1.1 + c.sol.sinT * 7;
    const brimPts: V[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI + (Math.PI * i) / 18;
      brimPts.push(c.F(vx + Math.cos(a) * 20, 13 + Math.sin(a) * 7.5));
    }
    for (let i = 18; i >= 0; i--) {
      const a = Math.PI + (Math.PI * i) / 18;
      brimPts.push(c.F(vx + Math.cos(a) * 18, 12.6 + Math.sin(a) * 1.6));
    }
    const brim = brimPts.map(T);
    s.shape(brim, { seed: `${c.seed}brim`, fill: dark, noLine: true, smooth: true, cut: 0.4 });
    s.outline(brim, { seed: `${c.seed}brimO`, w: 4.2, smooth: true });
  },
});

export const GLASSES: Accessory = {
  name: "lunettes",
  layer: "head",
  draw: (c) => {
    const { s, T } = c;
    const ring = (id: "A" | "B") => {
      const e = c.eyes[id];
      const pts = ellipse(c.F(e.x, e.y), 8.4, 8.2, c.sol.head.right, c.sol.head.up).map(T);
      s.fill(pts, "#bfe0f0", 0.22);
      s.outline(pts, { seed: `${c.seed}gl${id}`, w: 3.6, smooth: true, gaps: 0 });
      s.stroke([c.F(e.x - 3.5, e.y + 3.8), c.F(e.x - 1.5, e.y + 5.6)].map(T), { w: 2.2, seed: `${c.seed}glr${id}`, color: "#ffffff", opacity: 0.85 });
    };
    ring("A");
    ring("B");
    const a = c.eyes.A;
    const b = c.eyes.B;
    s.stroke([c.F(a.x + 8, a.y + 1), c.F((a.x + b.x) / 2, a.y + 2.4), c.F(b.x - 8, b.y + 1)].map(T), { w: 3, seed: `${c.seed}glB`, color: INK });
  },
};

export const SHIRT_TIE = (tie = "#a33a3a"): Accessory => ({
  name: "chemise-cravate",
  layer: "torso",
  draw: (c) => {
    const { s, T, TP } = c;
    const knot = [TP(-2.4, 37.4), TP(2.4, 37.4), TP(1.7, 33.4), TP(-1.7, 33.4)].map(T);
    const blade = [TP(-1.7, 33.6), TP(1.7, 33.6), TP(3.6, 9), TP(0, 4.6), TP(-3.6, 9)].map(T);
    s.shape(blade, { seed: `${c.seed}tieB`, fill: tie, noLine: true, cut: 0.4 });
    s.clipped(blade, () => c.shadeFill([TP(0.4, 40), TP(8, 40), TP(8, 0), TP(0.4, 0)].map(T), 0.4));
    s.outline(blade, { seed: `${c.seed}tieBO`, w: 3.4 });
    s.shape(knot, { seed: `${c.seed}tieK`, fill: tie, w: 3.4, cut: 0.3 });
    ([-1, 1] as const).forEach((sd) => {
      const col = [TP(sd * 7.4, 40), TP(sd * 1.2, 36.6), TP(sd * 5.2, 32.6)].map(T);
      s.shape(col, { seed: `${c.seed}col${sd}`, fill: "#fbfaf5", w: 3.2, cut: 0.3 });
    });
  },
});

export const ellipse = (c: V, rx: number, ry: number, ux: V = [1, 0], uy: V = [0, 1], n = 26): V[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return add(c, add(mul(ux, Math.cos(a) * rx), mul(uy, Math.sin(a) * ry)));
  });

export const OUTFITS = {
  base: OUTFIT_BASE,
  casquette: { ...OUTFIT_BASE, name: "casquette", accessories: [CAP()] },
  lunettes: { ...OUTFIT_BASE, name: "lunettes", sweat: "#6e6a7e", sweatDark: "#57536a", accessories: [GLASSES] },
  bureau: { ...OUTFIT_BASE, name: "bureau", sweat: "#dfe7f1", sweatDark: "#c3cfdd", pants: "#2c3042", accessories: [SHIRT_TIE()] },
} satisfies Record<string, Outfit>;

export { rot };
