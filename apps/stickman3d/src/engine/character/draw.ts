// Dessin encré du personnage universel, avec le même kit de trait que les décors.
// Tout est calculé en cm (repère du personnage) puis converti en pixels de texture.
import { INK, INK_FINE, P, Svg } from "../ink/ink";
import { add, BODY, clamp, DEG, Expression, len, lerpV, Limb, mul, Pose, rot, solve, Solved, sub, V, ArmSpec, LegSpec } from "./rig";

/** px d'écran par cm quand le personnage est à sa distance de jeu (~6,5 m) : sert à garder la même épaisseur de trait. */
export const SCREEN_PX_PER_CM = 3.48;
const u = (cm: number) => cm * SCREEN_PX_PER_CM;

const SHADE = "#7a72bf";
const MOUTH = "#4a1612";
const TONGUE = "#de6f69";
const TEETH = "#fffaf2";
const SCLERA = "#ffffff";
const BLUSH = "#f09a93";
const ANGER = "#cf3a2e";
/**
 * Lumière du décor, reprise automatiquement par le personnage :
 * côté d'où vient la lumière, teinte chaude du côté éclairé, teinte froide du côté ombre,
 * et teinte d'ambiance multipliée sur tout le personnage (nuit).
 */
export interface Light {
  from: "left" | "right";
  warm: string;
  cool: string;
  ambient?: string;
}
export const DAY_LIGHT: Light = { from: "left", warm: "#ffe6c2", cool: "#c9c2ea" };
/** direction vers l'ombre (fixée par la lumière au début de chaque dessin) */
let TO_SHADE: V = [0.8, -0.6];

export const LW = { body: 4.4, head: 5, face: 3.3, fine: 1.8 };

export interface Outfit {
  name: string;
  skin: string;
  sweat: string;
  sweatDark: string;
  pants: string;
  shoes: string;
  sole: string;
  accessories: Accessory[];
  /** haut : sweat (col roulé, bords côtelés) ou chemise/veste (bords nets) */
  top?: "sweat" | "shirt";
  /** silhouette : taille, carrure, ventre (1 / 1 / 0 = héros) */
  shape?: { height?: number; width?: number; belly?: number };
  /** cils (personnages féminins) */
  lashes?: boolean;
}

export interface Accessory {
  name: string;
  /** "torso" : par-dessus le sweat, sous les bras ; "head" : par-dessus la tête et le visage */
  layer: "torso" | "head" | "behindHead";
  draw: (c: DrawCtx) => void;
}

export interface DrawCtx {
  s: Svg;
  T: (v: V) => P;
  sol: Solved;
  outfit: Outfit;
  seed: string;
  /** visage : x vers la droite de la tête, y vers le haut, origine au centre de la tête */
  F: (x: number, y: number) => V;
  /** torse : origine au bassin */
  TP: (x: number, y: number) => V;
  faceX: number;
  eyes: { A: { x: number; y: number }; B: { x: number; y: number } };
  shadeFill: (pts: P[], op?: number) => void;
}

// ---------- géométrie ----------

const quad = (a: V, c: V, b: V, n = 16): V[] => {
  const out: V[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push(add(add(mul(a, (1 - t) * (1 - t)), mul(c, 2 * t * (1 - t))), mul(b, t * t)));
  }
  return out;
};

const ellV = (c: V, rx: number, ry: number, ux: V = [1, 0], uy: V = [0, 1], n = 32): V[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return add(c, add(mul(ux, Math.cos(a) * rx), mul(uy, Math.sin(a) * ry)));
  });

const resample = (pts: V[], step: number): V[] => {
  const out: V[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const L = len(sub(b, a));
    const n = Math.max(1, Math.ceil(L / step));
    for (let j = 1; j <= n; j++) out.push(lerpV(a, b, j / n));
  }
  return out;
};

/** coin arrondi (coude, genou) : courbe de Bézier autour du sommet b */
const roundCorner = (a: V, b: V, c: V, r: number): V[] => {
  const d1 = len(sub(b, a));
  const d2 = len(sub(c, b));
  const rr = Math.min(r, d1 * 0.45, d2 * 0.45);
  const p0 = add(b, mul(sub(a, b), rr / (d1 || 1)));
  const p2 = add(b, mul(sub(c, b), rr / (d2 || 1)));
  return quad(p0, b, p2, 8);
};

interface Tube {
  poly: V[];
  center: V[];
  normals: V[];
  widths: number[];
}

/** Membre en « tube » souple d'épaisseur variable, bouts arrondis. */
const tube = (path: V[], width: (t: number) => number): Tube => {
  const c = resample(path, 1.2);
  const cum = [0];
  for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + len(sub(c[i], c[i - 1])));
  const L = cum[cum.length - 1] || 1;
  const normals: V[] = [];
  const widths: number[] = [];
  const left: V[] = [];
  const right: V[] = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 2)];
    const b = c[Math.min(c.length - 1, i + 2)];
    const t = sub(b, a);
    const tl = len(t) || 1;
    const n: V = [-t[1] / tl, t[0] / tl];
    const w = width(cum[i] / L);
    normals.push(n);
    widths.push(w);
    left.push(add(c[i], mul(n, w / 2)));
    right.push(add(c[i], mul(n, -w / 2)));
  }
  const cap = (center: V, from: V, w: number): V[] => Array.from({ length: 7 }, (_, k) => add(center, mul(rot(from, (-k * Math.PI) / 6), w / 2)));
  const last = c.length - 1;
  const endCap = cap(c[last], normals[last], widths[last]).slice(1, -1);
  const startCap = cap(c[0], mul(normals[0], -1), widths[0]).slice(1, -1);
  return { poly: [...left, ...endCap, ...right.reverse(), ...startCap], center: c, normals, widths };
};

// ---------- dessin ----------

export interface DrawOpts {
  pose: Pose;
  expr: Expression;
  outfit: Outfit;
  /** origine du personnage (pieds) en px de texture */
  origin: [number, number];
  /** px de texture par cm */
  S: number;
  seed?: string;
  light?: Light;
  /** décor minimal dessiné sous le personnage (planches : tabouret…), en cm */
  under?: (s: Svg, T: (v: V) => P, k: number) => void;
}

export const drawCharacter = (s: Svg, o: DrawOpts) => {
  TO_SHADE = (o.light ?? DAY_LIGHT).from === "right" ? [-0.8, -0.6] : [0.8, -0.6];
  const shp = o.outfit.shape ?? {};
  const bw = shp.width ?? 1;
  const bh = shp.height ?? 1;
  const belly = shp.belly ?? 0;
  const isSweat = (o.outfit.top ?? "sweat") === "sweat";
  const sol = solve(o.pose, { width: bw });
  const { outfit, expr } = o;
  const seed = o.seed ?? "c";
  const sq = o.pose.squash ?? 0;
  const T = (v: V): P => [o.origin[0] + v[0] * (1 - sq * 0.45) * o.S * bh, o.origin[1] - v[1] * (1 + sq) * o.S * bh];
  const Tp = (pts: V[]) => pts.map(T);
  const shadeFill = (pts: P[], op = 0.5) => s.fill(pts, SHADE, op, ` style="mix-blend-mode:multiply"`);
  o.under?.(s, T, s.k);

  const { up, right, pelvis, wf } = sol;
  const shift = -sol.sinT * 2.5;
  const TP = (x: number, y: number): V => add(add(pelvis, mul(right, x * wf + shift)), mul(up, y));
  const hc = sol.head.c;
  const F = (x: number, y: number): V => add(add(hc, mul(sol.head.right, x)), mul(sol.head.up, y));
  const faceX = sol.sinT * 12;
  const eyeHalf = 8 * (0.62 + 0.38 * sol.cosT);
  const eyes = { A: { x: faceX - eyeHalf, y: 2 }, B: { x: faceX + eyeHalf, y: 2 } };
  const ctx: DrawCtx = { s, T, sol, outfit, seed, F, TP, faceX, eyes, shadeFill };

  /** ombre propre sur une forme (bande côté ombre d'un tube) */
  const tubeShade = (tb: Tube, op = 0.45) => {
    const avg = tb.normals.reduce((acc, n) => add(acc, n), [0, 0] as V);
    const sg = avg[0] * TO_SHADE[0] + avg[1] * TO_SHADE[1] >= 0 ? 1 : -1;
    const inner = tb.center.map((c, i) => add(c, mul(tb.normals[i], (sg * tb.widths[i]) / 2 * 0.45)));
    const outer = tb.center.map((c, i) => add(c, mul(tb.normals[i], (sg * tb.widths[i]) / 2 * 1.6)));
    s.clipped(Tp(tb.poly), () => shadeFill(Tp([...inner, ...outer.reverse()]), op));
  };

  /** croissant d'ombre : forme moins sa copie décalée vers la lumière */
  const crescent = (pts: V[], base: string, shiftCm: number, op = 0.4) => {
    const off = mul(TO_SHADE, -shiftCm);
    s.clipped(Tp(pts), () => {
      shadeFill(Tp(pts), op);
      s.fill(Tp(pts.map((p) => add(p, off))), base);
    });
  };

  // ----- jambes -----
  const drawLeg = (id: "A" | "B", lg: Limb, spec: LegSpec, far: boolean) => {
    const path = [lg.root, ...roundCorner(lg.root, lg.mid, lg.end, 5), lg.end];
    const tb = tube(path, (t) => (t < 0.9 ? BODY.leg[0] + (BODY.leg[1] - BODY.leg[0]) * t : BODY.leg[1] + (t - 0.9) * 8));
    const poly = Tp(tb.poly);
    s.shape(poly, { seed: `${seed}leg${id}`, fill: outfit.pants, noLine: true, cut: 0.5, misreg: 1.2 });
    tubeShade(tb, 0.34);
    if (far) s.clipped(poly, () => shadeFill(poly, 0.22));
    // pli derrière le genou
    if (lg.bendAngle > 0.25) {
      const back = mul(sub(lerpV(lg.root, lg.end, 0.5), lg.mid), 1 / (len(sub(lerpV(lg.root, lg.end, 0.5), lg.mid)) || 1));
      const k0 = add(lg.mid, mul(back, BODY.leg[0] * 0.38));
      s.stroke(Tp([add(k0, rot(back, 1.6)), k0, add(k0, rot(back, -1.6))].map((p, i) => (i === 1 ? p : lerpV(k0, p, 2.2)))), { w: LW.fine * 1.3, seed: `${seed}knee${id}`, color: INK_FINE, opacity: 0.7, taper: [0.3, 0.4] });
    }
    s.outline(poly, { seed: `${seed}legO${id}`, w: LW.body, smooth: true, gaps: 0.12 });
    // cuisse raccourcie (assis face à nous) : le genou vient vers la caméra
    if ((spec.scale ?? 1) < 0.7) {
      const kp = ellV(lg.mid, BODY.leg[0] * 0.66, BODY.leg[0] * 0.56, [1, 0], [0, 1], 20);
      s.shape(Tp(kp), { seed: `${seed}knee${id}C`, fill: outfit.pants, noLine: true, smooth: true, cut: 0.4 });
      crescent(kp, outfit.pants, 2.2, 0.35);
      s.outline(Tp(kp), { seed: `${seed}knee${id}O`, w: LW.body * 0.9, smooth: true, gaps: 0.1 });
    }
    drawShoe(id, lg.end, spec.foot ?? 0, far);
  };

  const drawShoe = (id: string, ankle: V, footDeg: number, far: boolean) => {
    const side = Math.abs(sol.sinT);
    const f = sol.facing;
    let upper: V[];
    let sole: V[];
    if (side > 0.45) {
      const sx = (0.55 + 0.45 * side) * f;
      const m = (pts: Array<[number, number]>) => pts.map(([x, y]) => add(ankle, rot([x * sx, y], footDeg * DEG * f)));
      upper = m([[-1, 6], [-5.6, 4.6], [-6.8, 1.5], [-6.4, -5.2], [0, -5.8], [8, -5.8], [13.5, -5], [15, -2.4], [13.2, 0.8], [7.5, 2.2], [2.4, 4.8]]);
      sole = m([[-6.7, -3.4], [14.8, -3.4], [14, -5.1], [8, -6.1], [-6.2, -5.8]]);
    } else {
      const out = (id === "A" ? -1 : 1) * 1.4;
      const m = (pts: Array<[number, number]>) => pts.map(([x, y]) => add(ankle, rot([x + out, y], footDeg * DEG)));
      upper = m([[-6.6, -5.8], [6.6, -5.8], [7.5, -2.8], [5.8, 1.8], [2.6, 3.6], [-2.6, 3.6], [-5.8, 1.8], [-7.5, -2.8]]);
      sole = m([[-7.1, -3.6], [7.1, -3.6], [6.9, -5.9], [-6.9, -5.9]]);
    }
    const up2 = Tp(upper);
    s.shape(up2, { seed: `${seed}shoe${id}`, fill: outfit.shoes, noLine: true, smooth: true, cut: 0.4, misreg: 1 });
    s.shape(Tp(sole), { seed: `${seed}sole${id}`, fill: outfit.sole, noLine: true, cut: 0.3, misreg: 0.8 });
    s.clipped(up2, () => shadeFill(Tp(upper.map((p) => add(p, [3.5, -2.5]))), 0.35));
    if (far) s.clipped(up2, () => shadeFill(up2, 0.2));
    s.outline(Tp([...upper]), { seed: `${seed}shoeO${id}`, w: LW.body * 0.9, smooth: true, gaps: 0.1 });
    // séparation semelle
    s.stroke(Tp([sole[0], sole[1]]), { w: LW.fine * 1.4, seed: `${seed}soleL${id}`, opacity: 0.85 });
  };

  // ----- bras -----
  const drawArm = (id: "A" | "B", ar: Limb, spec: ArmSpec, far: boolean) => {
    const path = [ar.root, ...roundCorner(ar.root, ar.mid, ar.end, 4.5), ar.end];
    const sc = spec.scale ?? 1;
    const w0 = BODY.sleeve[0] * (0.85 + 0.15 * sc);
    const w1 = BODY.sleeve[1] * (0.85 + 0.15 * sc);
    const tb = tube(path, (t) => w0 + (w1 - w0) * Math.min(1, t * 1.1));
    const poly = Tp(tb.poly);
    s.shape(poly, { seed: `${seed}arm${id}`, fill: outfit.sweat, noLine: true, cut: 0.5, misreg: 1.2 });
    tubeShade(tb, 0.34);
    if (far) s.clipped(poly, () => shadeFill(poly, 0.22));
    // plis de manche
    const n = tb.center.length;
    const at = (t: number) => Math.min(n - 1, Math.floor(t * (n - 1)));
    if (ar.bendAngle > 0.35) {
      const i = at(0.5);
      const inner = sub(lerpV(ar.root, ar.end, 0.5), ar.mid);
      const dir = mul(inner, 1 / (len(inner) || 1));
      const p0 = add(tb.center[i], mul(dir, tb.widths[i] * 0.42));
      s.stroke(Tp([add(p0, mul(dir, -2.2)), p0, add(p0, add(mul(dir, 0.8), rot(dir, Math.PI / 2)))]), { w: LW.fine * 1.3, seed: `${seed}elb${id}`, color: INK_FINE, opacity: 0.75, taper: [0.3, 0.4] });
    }
    [0.28, 0.7].forEach((t, j) => {
      const i = at(t);
      const nrm = tb.normals[i];
      const c = tb.center[i];
      const w = tb.widths[i];
      s.stroke(Tp([add(c, mul(nrm, w * 0.42)), add(add(c, mul(nrm, w * 0.12)), mul(rot(nrm, -Math.PI / 2), 1.2))]), { w: LW.fine, seed: `${seed}fold${id}${j}`, color: INK_FINE, opacity: 0.55, taper: [0.2, 0.6] });
    });
    s.outline(poly, { seed: `${seed}armO${id}`, w: LW.body, smooth: true, gaps: 0.12 });
    // poignet côtelé
    const i0 = at(0.86);
    const cuffPath = tb.center.slice(i0);
    if (cuffPath.length > 2) {
      const cuff = tube(cuffPath, () => w1 + 0.9);
      const cp = Tp(cuff.poly);
      s.shape(cp, { seed: `${seed}cuff${id}`, fill: outfit.sweatDark, noLine: true, cut: 0.3, misreg: 0.8 });
      const mid = cuff.center[Math.floor(cuff.center.length / 2)];
      const nm = cuff.normals[Math.floor(cuff.center.length / 2)];
      if (isSweat) s.clipped(cp, () => s.dashRow(T(add(mid, mul(nm, -(w1 + 1) / 2))), T(add(mid, mul(nm, (w1 + 1) / 2))), { n: 5, len: u(1.4), w: LW.fine * 0.9, opacity: 0.45, seed: `${seed}rib${id}` }));
      s.outline(cp, { seed: `${seed}cuffO${id}`, w: LW.body * 0.75, smooth: true });
    }
    drawHand(id, ar, spec, far);
  };

  /** haut du bras seul, redessiné par-dessus (bras croisés) */
  const drawUpperArm = (id: "A" | "B", ar: Limb) => {
    const tb = tube([ar.root, lerpV(ar.root, ar.mid, 0.5), ar.mid], (t) => BODY.sleeve[0] - t * 0.8);
    const poly = Tp(tb.poly);
    s.shape(poly, { seed: `${seed}up${id}`, fill: outfit.sweat, noLine: true, cut: 0.5, misreg: 1.2 });
    tubeShade(tb, 0.34);
    s.outline(poly, { seed: `${seed}upO${id}`, w: LW.body, smooth: true, gaps: 0.12 });
  };

  /** col roulé bas, devant la base de la tête : ancre la tête dans le sweat */
  const drawCollarFront = () => {
    const outer = quad(TP(-14.5, 37.2), TP(0, 31.8), TP(14.5, 37.2), 16);
    const top = quad(TP(12.6, 42.6), TP(0, 38.6), TP(-12.6, 42.6), 16);
    const band = [...outer, ...top];
    const pp = Tp(band);
    s.shape(pp, { seed: `${seed}rollc`, fill: outfit.sweatDark, noLine: true, smooth: true, cut: 0.4, misreg: 0.9 });
    s.clipped(pp, () => {
      shadeFill(Tp([TP(5, 46), TP(30, 46), TP(30, 30), TP(7, 30)]), 0.36);
      s.dashRow(T(TP(-11, 39.6)), T(TP(11, 39.6)), { n: 11, len: u(3.2), w: LW.fine * 0.9, opacity: 0.4, seed: `${seed}rollrib` });
    });
    s.outline(pp, { seed: `${seed}rollcO`, w: LW.body * 0.85, smooth: true, gaps: 0.1 });
  };

  // ----- mains -----
  const drawHand = (id: string, ar: Limb, spec: ArmSpec, far: boolean) => {
    const shape = spec.hand ?? "relaxed";
    if (shape === "hidden") return;
    const dir = sub(ar.end, ar.mid);
    const ang = spec.handAngle !== undefined ? spec.handAngle * DEG : Math.atan2(dir[1], dir[0]);
    const hs = spec.handScale ?? 1;
    const th = spec.thumb ?? (spec.bend === 1 ? -1 : 1);
    const W = add(ar.end, rot([-0.6 * hs, 0], ang));
    const H = (x: number, y: number): V => add(W, rot([x * hs, y * hs * th], ang));
    const Hp = (pts: Array<[number, number]>) => pts.map(([x, y]) => H(x, y));
    const skin = outfit.skin;
    const part = (pts: V[], key: string, smooth = true) => {
      const pp = Tp(pts);
      s.shape(pp, { seed: `${seed}${key}`, fill: skin, noLine: true, smooth, cut: 0.35, misreg: 0.9 });
      crescent(pts, skin, 1.6, 0.32);
      if (far) s.clipped(pp, () => shadeFill(pp, 0.2));
      s.outline(pp, { seed: `${seed}${key}O`, w: LW.body * 0.85, smooth, gaps: 0.08 });
    };
    const line = (pts: Array<[number, number]>, key: string, w = LW.fine * 1.3) =>
      s.stroke(Tp(Hp(pts)), { w, seed: `${seed}${key}`, color: INK, opacity: 0.85, taper: [0.25, 0.45] });

    if (shape === "relaxed") {
      part(Hp([[0, -3.4], [4, -4.5], [8.5, -4], [10.6, -1.6], [10.4, 1.8], [8.2, 3.8], [3.6, 4.1], [0, 3.4]]), `hand${id}`);
      line([[10.3, 0.9], [7.4, 0.8]], `hf1${id}`);
      line([[10.4, -0.8], [7.6, -0.9]], `hf2${id}`);
      part(Hp([[2.4, 3.1], [5.4, 6.4], [7.6, 6.3], [7.4, 4.4], [4.8, 2.3]]), `thumb${id}`);
    } else if (shape === "open") {
      part(Hp([[0, -3.6], [5.5, -4.6], [8.2, -2], [8.2, 2], [5.5, 4.6], [0, 3.6]]), `palm${id}`);
      [-36, -12, 12, 36].forEach((a, j) => {
        const base: [number, number] = [6.8 + Math.cos(a * DEG) * 1.2, Math.sin(a * DEG) * 3.6];
        const d: [number, number] = [Math.cos(a * DEG * 0.6), Math.sin(a * DEG * 0.6)];
        const L = j === 0 || j === 3 ? 4.4 : 5.4;
        const tipC: [number, number] = [base[0] + d[0] * L, base[1] + d[1] * L];
        const fpts = tube([H(base[0], base[1]), H(tipC[0], tipC[1])], () => 2.5 * hs).poly;
        part(fpts, `fing${id}${j}`);
      });
      part(tube([H(2.5, 3.2), H(4.5, 7.6)], () => 2.6 * hs).poly, `thumb${id}`);
    } else if (shape === "fist" || shape === "point") {
      if (shape === "point") part(tube([H(6, -1.6), H(14.6, -2.0)], () => 3.3 * hs).poly, `index${id}`);
      part(ellV(H(4.6, 0), 4.9 * hs, 4.5 * hs, rot([1, 0], ang), rot([0, th], ang), 22), `fist${id}`);
      line([[7.6, -1.2], [9.2, -0.2]], `k1${id}`);
      line([[7.4, 1.4], [9.0, 2.2]], `k2${id}`);
      line([[2.2, 3.4], [5.0, 3.0], [7.2, 1.0]], `th${id}`, LW.fine * 1.6);
    } else if (shape === "thumbUp") {
      part(ellV(H(4.6, 0), 4.9 * hs, 4.5 * hs, rot([1, 0], ang), rot([0, th], ang), 22), `fist${id}`);
      line([[7.6, -1.6], [9.2, -0.6]], `k1${id}`);
      line([[7.4, 0.8], [9.0, 1.6]], `k2${id}`);
      part(tube([H(3.4, 3.2), H(3.9, 10.2)], (t) => (3.1 - t * 0.3) * hs).poly, `thumbU${id}`);
    } else if (shape === "phone" || shape === "bills") {
      if (shape === "phone") {
        // téléphone tenu dans la paume (écran côté personnage : on voit la coque)
        const ph = Hp([[1.5, -3.8], [15.5, -3.8], [15.5, 3.8], [1.5, 3.8]]);
        const pp = Tp(ph);
        s.shape(pp, { seed: `${seed}phone${id}`, fill: "#2c2e3d", noLine: true, cut: 0.2, misreg: 0.5 });
        s.stroke(Tp(Hp([[2.6, 2.9], [14.4, 2.9]])), { w: LW.fine * 1.2, seed: `${seed}phHi${id}`, color: "#7d8ad0", opacity: 0.9 });
        s.fill(Tp(ellV(H(13, -1.6), 0.9 * hs, 0.9 * hs, [1, 0], [0, 1], 10)), "#5d6480");
        s.outline(pp, { seed: `${seed}phoneO${id}`, w: LW.body * 0.8 });
      } else {
        // liasse de billets
        [2, 1, 0].forEach((k) => {
          const b = Hp([[1 + k * 0.6, -4.2 + k * 0.7], [17 + k * 0.6, -4.6 + k * 0.7], [17.3 + k * 0.6, 3.8 + k * 0.7], [1.2 + k * 0.6, 4.2 + k * 0.7]]);
          const bp = Tp(b);
          s.shape(bp, { seed: `${seed}bill${id}${k}`, fill: k === 0 ? "#9cc77e" : "#86b56a", noLine: true, cut: 0.25 });
          if (k === 0) {
            s.outline(Tp(Hp([[3, -2.6], [15, -2.9], [15.2, 2.4], [3.2, 2.6]])), { seed: `${seed}billIn${id}`, w: LW.fine, color: "#3f6b34", lineOpacity: 0.8 });
            s.fill(Tp(ellV(H(9.2, 0), 1.9 * hs, 1.9 * hs, [1, 0], [0, 1], 14)), "#c9e3a8");
            s.outline(Tp(ellV(H(9.2, 0), 1.9 * hs, 1.9 * hs, [1, 0], [0, 1], 14)), { seed: `${seed}billC${id}`, w: LW.fine, color: "#3f6b34", smooth: true });
          }
          s.outline(bp, { seed: `${seed}billO${id}${k}`, w: LW.body * 0.6 });
        });
      }
      part(ellV(H(2.6, 0.4), 4.0 * hs, 4.6 * hs, rot([1, 0], ang), rot([0, th], ang), 20), `palm${id}`);
      part(tube([H(3.6, 3.6), H(8.2, 3.2)], () => 2.6 * hs).poly, `grip${id}`);
    } else if (shape === "card" || shape === "ticket") {
      // carte bancaire ou ticket de loto, pincé entre le pouce et les doigts
      // objets grossis ×1,5 : lisibles à l'échelle du personnage (exagération de dessin animé)
      const L0 = 3;
      const len = (shape === "card" ? 9 : 12) * 1.5;
      const wid = (shape === "card" ? 5.6 : 7.4) * 1.5;
      const it = Hp([[L0, -wid / 2], [L0 + len, -wid / 2], [L0 + len, wid / 2], [L0, wid / 2]]);
      const ip = Tp(it);
      s.shape(ip, { seed: `${seed}${shape}${id}`, fill: shape === "card" ? "#3a55bf" : "#f6f1e3", noLine: true, cut: 0.2, misreg: 0.5 });
      s.clipped(ip, () => {
        if (shape === "card") {
          s.fill(Tp(Hp([[L0, -wid / 2 + 1.2], [L0 + len, -wid / 2 + 1.2], [L0 + len, -wid / 2 + 2.2], [L0, -wid / 2 + 2.2]])), "#2b3f8f");
          s.fill(Tp(Hp([[L0 + 8.4, 0.4], [L0 + 10.8, 0.4], [L0 + 10.8, 2.4], [L0 + 8.4, 2.4]])), "#e9b94f");
          s.fill(Tp(Hp([[L0, wid / 2 - 0.8], [L0 + len, wid / 2 - 0.8], [L0 + len, wid / 2], [L0, wid / 2]])), "#e9b94f", 0.8);
        } else {
          for (let gx = 0; gx < 4; gx++)
            for (let gy = 0; gy < 3; gy++) {
              const bx = L0 + 2.1 + gx * 3.75;
              const by = -wid / 2 + 1.8 + gy * 2.85;
              s.outline(Tp(Hp([[bx, by], [bx + 2.5, by], [bx + 2.5, by + 2], [bx, by + 2]])), { seed: `${seed}tk${id}${gx}${gy}`, w: LW.fine * 0.7, color: "#cc4431", lineOpacity: 0.8 });
              if ((gx * 3 + gy) % 4 === 1) s.stroke(Tp(Hp([[bx + 0.3, by + 0.3], [bx + 2.2, by + 1.7]])), { w: LW.fine, seed: `${seed}tx${id}${gx}${gy}`, color: INK });
            }
        }
      });
      s.outline(ip, { seed: `${seed}${shape}O${id}`, w: LW.body * 0.7 });
      part(ellV(H(2.6, 0.4), 4.0 * hs, 4.6 * hs, rot([1, 0], ang), rot([0, th], ang), 20), `palm${id}`);
      part(tube([H(3.6, 3.6), H(7.4, 2.6)], () => 2.6 * hs).poly, `grip${id}`);
    } else if (shape === "glass" || shape === "coffee" || shape === "suitcase" || shape === "bag" || shape === "keys") {
      // objets tenus droits (verre, café) ou qui pendent (valise, sac, clés) : dessinés à la verticale du poing
      const fc = H(4.6, 0);
      const big = shape === "glass" || shape === "coffee" || shape === "keys" ? 1.5 : 1;
      const at = (x: number, y: number): V => add(fc, [x * hs * big, y * hs * big]);
      const ink = (pts: V[], fill: string, key: string, w = LW.body * 0.8, smooth = false) => {
        const pp = Tp(pts);
        s.shape(pp, { seed: `${seed}${key}${id}`, fill, noLine: true, smooth, cut: 0.3, misreg: 0.6 });
        // moitié côté ombre (opposée à la lumière du décor)
        const sx = TO_SHADE[0] > 0 ? 1 : -1;
        s.clipped(pp, () => shadeFill(Tp([at(sx * 1, 60), at(sx * 60, 60), at(sx * 60, -60), at(sx * 1, -60)]), 0.35));
        s.outline(pp, { seed: `${seed}${key}O${id}`, w, smooth });
      };
      if (shape === "glass") {
        // flûte de champagne : pied tenu dans le poing
        s.stroke(Tp([at(0, -3), at(0, 11)]), { w: LW.fine * 1.6, seed: `${seed}stem${id}`, color: "#cfe6f2" });
        ink([at(-2.6, 26), at(2.6, 26), at(2.0, 14), at(0, 11), at(-2.0, 14)], "#d9eef7", "flute", LW.body * 0.6);
        s.fill(Tp([at(-2.2, 23), at(2.2, 23), at(1.8, 14.5), at(0, 12), at(-1.8, 14.5)]), "#f1cf6a", 0.9);
        [[0.5, 16], [-0.6, 19], [0.8, 21]].forEach(([bx, by], k) => s.fill(Tp(ellV(at(bx, by), 0.45, 0.45, [1, 0], [0, 1], 8)), "#fff6d0", 0.9));
      } else if (shape === "coffee") {
        ink([at(-4.2, 9), at(4.2, 9), at(3.2, -6), at(-3.2, -6)], "#f4ecdb", "cupC");
        ink([at(-3.9, 4), at(3.9, 4), at(3.5, -1.5), at(-3.5, -1.5)], "#b97a45", "sleeve", LW.fine * 1.4);
        ink([at(-4.7, 11.2), at(4.7, 11.2), at(4.5, 9), at(-4.5, 9)], "#e9e2d4", "lid", LW.fine * 1.6);
      } else if (shape === "suitcase") {
        s.stroke(Tp([at(-4, -2), at(-4, 1.5), at(4, 1.5), at(4, -2)]), { w: LW.body, seed: `${seed}handle${id}`, color: "#3a2418" });
        ink([at(-21, -3), at(21, -3), at(21, -36), at(-21, -36)], "#9a5a34", "case", LW.body);
        [-12, 12].forEach((sx, k) => ink([at(sx - 1.6, -3), at(sx + 1.6, -3), at(sx + 1.6, -36), at(sx - 1.6, -36)], "#6e3f24", `strap${k}`, LW.fine * 1.4));
        [-13, 11].forEach((sx, k) => ink([at(sx, -12), at(sx + 2.4, -12), at(sx + 2.4, -15), at(sx, -15)], "#e9b94f", `buckle${k}`, LW.fine * 1.2));
      } else if (shape === "bag") {
        s.stroke(Tp([at(-7, -13), at(-6, -2), at(0, 2), at(6, -2), at(7, -13)]), { w: LW.body * 0.9, seed: `${seed}bagH${id}`, color: "#5a1f28" });
        const bag = [at(-11, -13), at(11, -13), at(14, -34), at(-14, -34)];
        ink(bag, "#8f2d3a", "bag", LW.body);
        s.clipped(Tp(bag), () => {
          for (let k = -3; k <= 3; k++) {
            s.stroke(Tp([at(k * 6 - 10, -13), at(k * 6 + 10, -34)]), { w: LW.fine, seed: `${seed}q1${id}${k}`, color: "#6e1f2b", opacity: 0.8 });
            s.stroke(Tp([at(k * 6 + 10, -13), at(k * 6 - 10, -34)]), { w: LW.fine, seed: `${seed}q2${id}${k}`, color: "#6e1f2b", opacity: 0.8 });
          }
        });
        ink([at(-2.4, -14), at(2.4, -14), at(2.4, -18), at(-2.4, -18)], "#e9b94f", "clasp", LW.fine * 1.3);
      } else {
        // clés de voiture : anneau, deux clés, boîtier (sans logo)
        s.outline(Tp(ellV(at(0, -5.5), 2.2, 2.2, [1, 0], [0, 1], 14)), { seed: `${seed}ring${id}`, w: LW.fine * 1.6, smooth: true, color: "#8a90a6" });
        ink([at(-1.2, -7.5), at(0.2, -7.5), at(0.4, -15), at(-1.0, -15)], "#c9ced9", "key1", LW.fine * 1.3);
        ink([at(0.8, -7.2), at(2.4, -7.6), at(4.6, -13.5), at(3.2, -14)], "#e9b94f", "key2", LW.fine * 1.3);
        ink([at(-5.6, -7.4), at(-1.8, -7.4), at(-1.6, -14.5), at(-5.8, -14.5)], "#2c2a33", "fob", LW.fine * 1.5, true);
        [-11, -13].forEach((y, k) => s.fill(Tp(ellV(at(-3.7, y + 2), 0.8, 0.6, [1, 0], [0, 1], 8)), "#8a90a6"));
      }
      part(ellV(H(4.6, 0), 4.9 * hs, 4.5 * hs, rot([1, 0], ang), rot([0, th], ang), 22), `fist${id}`);
      line([[7.6, -1.2], [9.2, -0.2]], `k1${id}`);
      line([[7.4, 1.4], [9.0, 2.2]], `k2${id}`);
    } else if (shape === "pointViewer") {
      // index pointé vers la caméra : poing, puis doigt en raccourci dont le bout (plus proche) est plus gros
      part(ellV(H(4.2, 0.6), 5.2 * hs, 4.8 * hs, rot([1, 0], ang), rot([0, th], ang), 24), `fist${id}`);
      line([[1.2, 3.8], [4.4, 4.2], [6.8, 2.8]], `th${id}`, LW.fine * 1.6);
      line([[6.9, -0.4], [8.3, 0.6]], `k1${id}`);
      const base = H(6.2, -2.4);
      const tipC = H(9.8, -4.6);
      const finger = tube([base, tipC], (t) => (2.6 + t * 1.0) * hs).poly;
      part(finger, `index${id}`);
      const tipPts = ellV(tipC, 2.15 * hs, 2.05 * hs, [1, 0], [0, 1], 18);
      part(tipPts, `tip${id}`);
      const nail = ellV(add(tipC, mul(sub(tipC, base), 0.12)), 1.25 * hs, 0.95 * hs, [1, 0], [0, 1], 12);
      s.fill(Tp(nail), "#f2d6cc");
      s.outline(Tp(nail), { seed: `${seed}nail${id}`, w: LW.fine * 1.1, smooth: true });
      // pli de la phalange
      const mid = lerpV(base, tipC, 0.45);
      const nn = rot(mul(sub(tipC, base), 1 / (len(sub(tipC, base)) || 1)), Math.PI / 2);
      s.stroke(Tp([add(mid, mul(nn, 1.1 * hs)), add(mid, mul(nn, -0.2 * hs))]), { w: LW.fine * 1.2, seed: `${seed}phal${id}`, opacity: 0.8 });
      // traits d'insistance autour du bout du doigt
      [-40, 0, 40].forEach((a, k) => {
        const d = rot(mul(sub(tipC, base), 1 / (len(sub(tipC, base)) || 1)), a * DEG);
        s.stroke(Tp([add(tipC, mul(d, 4.6 * hs)), add(tipC, mul(d, 7.6 * hs))]), { w: LW.fine * 1.6, seed: `${seed}emph${id}${k}`, taper: [0.2, 0.5] });
      });
    }
  };

  // ----- torse -----
  const torsoPts: Array<[number, number]> = [
    [-14, -6], [-7, -7.1], [0, -7.4], [7, -7.1], [14, -6], [15.6, 8], [15.8, 22], [16.6, 33], [13, 38.4],
    [6.6, 39.6], [3, 37.6], [0, 37], [-3, 37.6], [-6.6, 39.6], [-13, 38.4], [-16.6, 33], [-15.8, 22], [-15.6, 8],
  ];
  const drawTorso = () => {
    // ventre : le milieu du torse s'élargit
    const pts = torsoPts.map(([x, y]) => TP(x * bw * (1 + belly * 0.34 * Math.max(0, 1 - Math.abs(y - 11) / 20)), y));
    const pp = Tp(pts);
    s.shape(pp, { seed: `${seed}torso`, fill: outfit.sweat, noLine: true, smooth: true, cut: 0.6, misreg: 1.4 });
    s.clipped(pp, () => {
      // ombre côté droit (lumière à gauche), bord légèrement courbe
      shadeFill(Tp([TP(9.5, 41), TP(12, 22), TP(10.5, 4), TP(9.5, -9), TP(30, -9), TP(30, 41)]), 0.32);
      // ombre portée de la tête sur la poitrine
      shadeFill(Tp(ellV(TP(1.5, 36.5), 13 * wf, 4.6, right, up, 24)), 0.45);
      // bas côtelé (sweat seulement)
      if (isSweat) {
        const hem = Tp([TP(-16 * bw, -1.6), TP(16 * bw, -1.6), TP(16 * bw, -9), TP(-16 * bw, -9)]);
        s.fill(hem, outfit.sweatDark);
        shadeFill(Tp([TP(6, -1.6), TP(16 * bw, -1.6), TP(16 * bw, -9), TP(6, -9)]), 0.35);
        s.dashRow(T(TP(-14 * bw, -2.4)), T(TP(14 * bw, -2.4)), { n: 16, len: u(3.6), w: LW.fine * 0.9, opacity: 0.4, seed: `${seed}hemrib` });
        s.stroke(Tp([TP(-15 * bw, -1.6), TP(15 * bw, -1.6)]), { w: LW.fine * 1.5, seed: `${seed}hemL`, opacity: 0.8 });
      }
      // plis
      s.stroke(Tp([TP(-11.5, 29), TP(-9, 26.5), TP(-6.5, 25)]), { w: LW.fine * 1.2, seed: `${seed}pl1`, color: INK_FINE, opacity: 0.6, taper: [0.2, 0.6] });
      s.stroke(Tp([TP(11.5, 29), TP(9, 26.5), TP(6.5, 25)]), { w: LW.fine * 1.2, seed: `${seed}pl2`, color: INK_FINE, opacity: 0.6, taper: [0.2, 0.6] });
      s.stroke(Tp([TP(-7, 2.5), TP(-3.5, 3.6), TP(-0.5, 3.2)]), { w: LW.fine * 1.1, seed: `${seed}pl3`, color: INK_FINE, opacity: 0.5, taper: [0.3, 0.5] });
      s.stroke(Tp([TP(3, 1.2), TP(6.5, 2.4), TP(9, 2)]), { w: LW.fine * 1.1, seed: `${seed}pl4`, color: INK_FINE, opacity: 0.5, taper: [0.3, 0.5] });
    });
    s.outline(pp, { seed: `${seed}torsoO`, w: LW.body, smooth: true, gaps: 0.12 });
    if (!isSweat) return;
    // col côtelé
    const outer = quad(TP(-7.2, 39.8), TP(0, 35.4), TP(7.2, 39.8), 14);
    const inner = quad(TP(5.4, 40.8), TP(0, 37.8), TP(-5.4, 40.8), 14);
    const collar = Tp([...outer, ...inner]);
    s.shape(collar, { seed: `${seed}collar`, fill: outfit.sweatDark, noLine: true, cut: 0.3, misreg: 0.8 });
    s.outline(Tp(outer), { seed: `${seed}collarO`, w: LW.body * 0.75, closed: false, smooth: true });
  };

  // ----- tête -----
  const headPts = ellV(hc, BODY.headRx, BODY.headRy, sol.head.right, sol.head.up, 40);
  const drawHead = () => {
    const pp = Tp(headPts);
    s.shape(pp, { seed: `${seed}head`, fill: outfit.skin, noLine: true, smooth: true, cut: 0.6, misreg: 1.5 });
    crescent(headPts, outfit.skin, 6.5, 0.34);
    s.outline(pp, { seed: `${seed}headO`, w: LW.head, smooth: true, gaps: 0.1 });
    drawFace();
  };

  const drawFace = () => {
    const e = expr;
    // joues roses
    if (e.blush > 0) {
      ([-1, 1] as const).forEach((side) => {
        const cx = faceX + side * 14.5 * (0.6 + 0.4 * sol.cosT);
        const c = F(cx, -7);
        s.fill(Tp(ellV(c, 4.6, 2.5, sol.head.right, sol.head.up, 18)), BLUSH, 0.55 * e.blush);
        for (let k = 0; k < 3; k++) {
          const p = F(cx - 2 + k * 1.9, -6.2);
          s.stroke(Tp([p, add(p, mul(add(sol.head.right, mul(sol.head.up, -1)), 1.1))]), { w: LW.fine * 1.1, seed: `${seed}bl${side}${k}`, color: "#c9554c", opacity: 0.7 * e.blush, taper: [0.3, 0.3] });
        }
      });
    }
    if ((e.gloom ?? 0) > 0) {
      s.clipped(Tp(headPts), () => {
        // pâleur en dégradé sur le haut du front (pas de bande nette)
        [[24, 40, 0.22], [19, 24, 0.14], [15, 19, 0.07]].forEach(([y0, y1, op]) =>
          s.fill(Tp([F(-40, y0), F(40, y0), F(40, y1), F(-40, y1)]), "#8f97dc", op * (e.gloom ?? 0), ` style="mix-blend-mode:multiply"`),
        );
        for (let k = 0; k < 6; k++) {
          const x = faceX - 13 + k * 5.2;
          s.stroke(Tp([F(x, 27 - (k % 2) * 2), F(x + 0.3, 15 + (k % 3))]), { w: LW.fine * 1.5, seed: `${seed}gl${k}`, color: "#4c4f9a", opacity: 0.8 * (e.gloom ?? 0), taper: [0.1, 0.6] });
        }
      });
    }
    drawEye("A", -1);
    drawEye("B", 1);
    drawMouth();
    const tears = e.tears ?? 0;
    if (tears > 0) {
      ([["A", -1], ["B", 1]] as const).forEach(([id, side]) => {
        const ex = eyes[id].x;
        const ey = eyes[id].y;
        if (e.eyeMode === "happy") {
          // larmes de joie : gouttes qui jaillissent des coins des yeux
          [0, 1].forEach((k) => {
            const c = F(ex + side * (9 + k * 4.5), ey + 1 - k * 3);
            const drop: V[] = Array.from({ length: 16 }, (_, j) => {
              const a = (j / 16) * Math.PI * 2;
              const r = 1.6 * tears * (1 + 0.6 * Math.max(0, Math.sin(a)));
              return add(c, rot([Math.cos(a) * r * 0.8, Math.sin(a) * r], side * 0.6));
            });
            s.shape(Tp(drop), { seed: `${seed}jt${id}${k}`, fill: "#9fdcf7", w: LW.fine * 1.2, smooth: true });
          });
        } else {
          // coulées le long des joues
          const len = 24 * tears;
          const left: V[] = [];
          const right: V[] = [];
          for (let k = 0; k <= 10; k++) {
            const t = k / 10;
            const x = ex + side * 3.5 + Math.sin(t * 3) * 0.8 * side;
            const y = ey - 6.5 - t * len;
            const wdt = 1.1 + t * 1.6;
            left.push(F(x - wdt, y));
            right.push(F(x + wdt, y));
          }
          const stream = [...left, ...right.reverse()];
          s.shape(Tp(stream), { seed: `${seed}tear${id}`, fill: "#9fdcf7", noLine: true, smooth: true, cut: 0.2 });
          s.fill(Tp(stream.map((p) => add(p, mul(TO_SHADE, 0.7)))), "#6fb6e0", 0.35);
          s.outline(Tp(stream), { seed: `${seed}tearO${id}`, w: LW.fine * 1.3, smooth: true, color: "#2f4f7a" });
        }
      });
    }
    if ((e.sweat ?? 0) > 0) {
      const c = F(-(faceX * 0.3) + 24, 15);
      const sc = e.sweat ?? 0;
      const drop: V[] = Array.from({ length: 20 }, (_, j) => {
        const a = (j / 20) * Math.PI * 2;
        const r = 2.6 * sc;
        const pinch = Math.sin(a) > 0 ? 1 + 1.4 * Math.sin(a) ** 3 : 1;
        return add(c, [Math.cos(a) * r / pinch, Math.sin(a) * r * pinch]);
      });
      s.shape(Tp(drop), { seed: `${seed}sweat`, fill: "#a6e0fa", w: LW.fine * 1.5, smooth: true });
      s.fill(Tp(ellV(add(c, [-0.8 * sc, 0.4 * sc]), 0.6 * sc, 1 * sc, [1, 0], [0, 1], 10)), "#ffffff", 0.9);
    }
    if (e.mark === "anger") {
      const c = F(19, 20);
      for (let k = 0; k < 4; k++) {
        const pts: V[] = [[1.1, 4.4], [2.0, 2.0], [4.4, 1.1]].map((p) => add(c, rot(p as V, (k * Math.PI) / 2 + sol.head.angle * -1)));
        s.stroke(Tp(pts), { w: LW.face * 1.05, seed: `${seed}ang${k}`, color: ANGER, taper: [0.25, 0.25] });
      }
    } else if (e.mark === "heart") {
      const c = F(21, 24);
      const hp = Array.from({ length: 30 }, (_, k) => {
        const t = (k / 30) * Math.PI * 2;
        return add(c, [16 * Math.sin(t) ** 3 * 0.32, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.32] as V);
      });
      s.shape(Tp(hp), { seed: `${seed}mheart`, fill: "#e5404f", w: LW.face * 0.9, smooth: true });
    } else if (e.mark === "zzz") {
      // « Z » de sommeil qui montent en grandissant
      [0, 1, 2].forEach((k) => {
        const c = F(24 + k * 7, 22 + k * 9);
        const z = 2.4 + k * 1.3;
        s.stroke(Tp([add(c, [-z, z]), add(c, [z, z]), add(c, [-z, -z]), add(c, [z, -z])]), { w: LW.face * (0.75 + k * 0.15), seed: `${seed}z${k}`, color: "#5d63a8", taper: [0.05, 0.05], smooth: false });
      });
    } else if (e.mark === "surprise") {
      [62, 90, 118].forEach((a, k) => {
        const d: V = rot([Math.cos(a * DEG), Math.sin(a * DEG)], -sol.head.angle);
        const r0 = BODY.headRy + 5;
        s.stroke(Tp([add(hc, mul(d, r0)), add(hc, mul(d, r0 + 6.5))]), { w: LW.face, seed: `${seed}sur${k}`, taper: [0.15, 0.5] });
      });
    }
  };

  const drawEye = (id: "A" | "B", side: -1 | 1) => {
    const e = expr;
    const far = (side === -1 && sol.sinT > 0.2) || (side === 1 && sol.sinT < -0.2);
    const sx = far ? 1 - 0.32 * Math.abs(sol.sinT) : 1;
    const sc = e.eyeScale;
    const rx = 6.4 * sc;
    const ry = 7.8 * sc;
    const ex = eyes[id].x;
    const ey = eyes[id].y;
    const E = (x: number, y: number): V => F(ex + x * sx, ey + y);
    const ell = (rxx: number, ryy: number, cx = 0, cy = 0, n = 28): V[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return E(cx + Math.cos(a) * rxx, cy + Math.sin(a) * ryy);
      });
    // sourcils
    const by = ry + 3.6 + e.browY + (side === 1 ? (e.browAsym ?? 0) * 3.8 : -(e.browAsym ?? 0) * 1.4);
    const inner = -side * 4.8;
    const outer = side * 6.8;
    const brow: V[] = [E(inner, by + e.browTilt * 3), E(0, by + e.browArch * 1.8 + e.browTilt * 0.9), E(outer, by - e.browTilt * 1.2 - 0.6)];
    s.stroke(Tp(brow), { w: LW.face * 1.5, seed: `${seed}brow${id}`, taper: [0.1, 0.65], pressure: 0.3 });

    if (e.eyeMode === "heart") {
      const hs = 0.52 * sc;
      const heart: V[] = Array.from({ length: 40 }, (_, k) => {
        const t = (k / 40) * Math.PI * 2;
        return E(16 * Math.sin(t) ** 3 * hs * 0.55, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * hs * 0.55 - 0.5);
      });
      const hp = Tp(heart);
      s.shape(hp, { seed: `${seed}heart${id}`, fill: "#e5404f", noLine: true, smooth: true, cut: 0.3, misreg: 0.6 });
      s.clipped(hp, () => shadeFill(Tp(ell(rx * 1.1, ry * 1.1, 4.2, -4.2)), 0.35));
      s.fill(Tp(ell(1.5 * sc, 1.1 * sc, -2.6 * sc, 2.6 * sc, 12)), "#ffffff", 0.9);
      s.outline(hp, { seed: `${seed}heartO${id}`, w: LW.face, smooth: true, gaps: 0.05 });
      return;
    }
    if (e.eyeMode === "happy" || e.eyeMode === "closed") {
      const pts: V[] = [];
      for (let k = 0; k <= 12; k++) {
        const x = -rx + (2 * rx * k) / 12;
        const b = 1 - (x / rx) ** 2;
        pts.push(E(x, e.eyeMode === "happy" ? -2.5 + 5.5 * b : -0.5 - 2.4 * b));
      }
      s.stroke(Tp(pts), { w: LW.face * 1.3, seed: `${seed}eyeC${id}`, taper: [0.2, 0.2], pressure: 0.25 });
      return;
    }
    const scl = Tp(ell(rx, ry));
    s.shape(scl, { seed: `${seed}scl${id}`, fill: SCLERA, noLine: true, cut: 0.25, misreg: 0.5 });
    s.clipped(scl, () => {
      const pr = e.pupil;
      const pc: V = [e.look[0] * rx * 0.42, e.look[1] * ry * 0.35 - 0.6];
      s.fill(Tp(ell(3.4 * pr * sc, 4.3 * pr * sc, pc[0], pc[1], 22)), INK);
      s.fill(Tp(ell(1.4 * sc, 1.55 * sc, pc[0] - 1.2 * sc, pc[1] + 1.6 * sc, 14)), "#ffffff");
      s.fill(Tp(ell(0.65 * sc, 0.65 * sc, pc[0] + 1.5 * sc, pc[1] - 1.7 * sc, 10)), "#ffffff", 0.9);
      // ombre de la paupière sur le blanc de l'œil
      shadeFill(Tp(ell(rx * 1.05, ry * 0.5, 0, ry * 0.95, 20)), 0.28);
      if (e.eyeOpen < 1) {
        const yl = -ry + 2 * ry * clamp(e.eyeOpen, 0, 1);
        const slope = Math.tan(e.lid * DEG * (side === -1 ? -1 : 1));
        const X0 = -rx - 2;
        const X1 = rx + 2;
        s.fill(Tp([E(X0, yl + X0 * slope), E(X1, yl + X1 * slope), E(X1, ry + 6), E(X0, ry + 6)]), outfit.skin);
        const lidLine: V[] = [];
        for (let k = 0; k <= 16; k++) {
          const x = -rx + (2 * rx * k) / 16;
          lidLine.push(E(x, yl + x * slope));
        }
        s.stroke(Tp(lidLine), { w: LW.face * 1.15, seed: `${seed}lid${id}`, taper: [0.05, 0.05], pressure: 0.2 });
      }
      if (e.lowerLid > 0) {
        const yb = -ry + e.lowerLid * ry * 0.95;
        const pts: V[] = [];
        for (let k = 0; k <= 16; k++) {
          const x = -rx - 1 + ((2 * rx + 2) * k) / 16;
          pts.push(E(x, yb + 1.8 * (1 - (x / rx) ** 2)));
        }
        s.fill(Tp([...pts, E(rx + 1, -ry - 4), E(-rx - 1, -ry - 4)]), outfit.skin);
        s.stroke(Tp(pts), { w: LW.face * 0.8, seed: `${seed}llid${id}`, taper: [0.1, 0.1] });
      }
    });
    s.outline(scl, { seed: `${seed}sclO${id}`, w: LW.face, smooth: true, gaps: 0.06 });
    if (outfit.lashes) {
      const yTop = e.eyeOpen < 1 ? -ry + 2 * ry * clamp(e.eyeOpen, 0, 1) : ry;
      [0, 1, 2].forEach((k) => {
        const a = (0.15 + k * 0.17) * Math.PI;
        const x0 = side * Math.cos(a) * rx;
        const y0 = Math.min(yTop, Math.sin(a) * ry);
        s.stroke(Tp([E(x0, y0), E(x0 + side * (1.6 + k * 0.2), y0 + 2.1 - k * 0.3)]), { w: LW.fine * 1.5, seed: `${seed}lash${id}${k}`, taper: [0.1, 0.7] });
      });
    }
    if ((e.bags ?? 0) > 0) {
      const pts: V[] = [];
      for (let k = 0; k <= 10; k++) {
        const x = -rx * 0.8 + (1.6 * rx * k) / 10;
        pts.push(E(x, -ry - 1.6 - 1.6 * (1 - (x / rx) ** 2)));
      }
      s.stroke(Tp(pts), { w: LW.fine * 1.4, seed: `${seed}bag${id}`, color: "#6a5d8c", opacity: 0.75 * (e.bags ?? 0), taper: [0.3, 0.3] });
      shadeFill(Tp([...pts, ...pts.map((p) => add(p, mul(sol.head.up, 1.6))).reverse()]), 0.3 * (e.bags ?? 0));
    }
  };

  const drawMouth = () => {
    const e = expr;
    const cx = faceX * 1.05;
    const cy = -13 + (e.jaw ?? 0) * 5;
    const w = e.width * (0.75 + 0.25 * sol.cosT);
    const M = (p: V): V => F(p[0], p[1]);
    let poly: V[];
    let upper: V[];
    let lower: V[];
    if (e.round > 0.5 && e.open > 0.1) {
      poly = Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        return [cx + Math.cos(a) * w, cy - e.open * 2.5 + Math.sin(a) * e.open * 7.2] as V;
      });
      upper = poly.filter((p) => p[1] >= cy - e.open * 2.5).sort((a, b) => a[0] - b[0]);
      lower = poly.filter((p) => p[1] < cy - e.open * 2.5).sort((a, b) => b[0] - a[0]);
    } else {
      const sk = e.smirk ?? 0;
      const L: V = [cx - w, cy + e.smile * 3.2 - sk * 1.2];
      const R: V = [cx + w, cy + e.smile * 3.2 + sk * 3.6];
      upper = quad(L, [cx + sk * 2, cy - e.smile * 1.6 + e.open * 2.6], R);
      lower = quad(R, [cx + sk * 1.5, cy - e.smile * 5.2 - e.open * 15 * (1 + (e.jaw ?? 0))], L);
      const wv = e.wavy ?? 0;
      if (wv > 0) {
        const wob = (pts: V[], ph: number) => pts.map((p, i) => [p[0], p[1] + Math.sin((i / (pts.length - 1)) * Math.PI * 5 + ph) * wv * 1.1 * Math.sin((i / (pts.length - 1)) * Math.PI)] as V);
        upper = wob(upper, 0);
        lower = wob(lower, 1.3);
      }
      poly = [...upper, ...lower.slice(1, -1)];
      if (e.open < 0.08) {
        s.stroke(Tp(upper.map(M)), { w: LW.face * 1.1, seed: `${seed}mouthC`, taper: [0.18, 0.18], pressure: 0.3 });
        if (Math.abs(e.smile) > 0.45) {
          const sg = Math.sign(e.smile);
          [L, R].forEach((c, k) => {
            const dx = k === 0 ? -1 : 1;
            s.stroke(Tp([M([c[0] - dx * 0.2, c[1] - sg * 1.4]), M([c[0] + dx * 0.9, c[1] + sg * 0.6])]), { w: LW.fine * 1.4, seed: `${seed}dimp${k}`, taper: [0.3, 0.3] });
          });
        }
        return;
      }
    }
    const pp = Tp(poly.map(M));
    s.shape(pp, { seed: `${seed}mouth`, fill: MOUTH, noLine: true, smooth: true, cut: 0.2, misreg: 0.4 });
    s.clipped(pp, () => {
      const minY = Math.min(...poly.map((p) => p[1]));
      if (e.tongue) s.fill(Tp(ellV([cx + 0.5, minY + 2.6], w * 0.62, 4, [1, 0], [0, 1], 20).map(M)), TONGUE);
      if (e.teeth !== "none") {
        const top = [...upper, ...upper.map((p) => [p[0], p[1] - 2.4] as V).reverse()];
        s.fill(Tp(top.map(M)), TEETH);
        if (e.teeth === "both") {
          const bot = [...lower, ...lower.map((p) => [p[0], p[1] + 2.2] as V).reverse()];
          s.fill(Tp(bot.map(M)), TEETH);
        }
      }
    });
    s.outline(pp, { seed: `${seed}mouthO`, w: LW.face, smooth: true, gaps: 0.05 });
  };

  // ----- ordre de dessin -----
  const turned = Math.abs(sol.turn) > 0.15;
  const armList = [
    { id: "A" as const, limb: sol.arms.A, spec: o.pose.armA },
    { id: "B" as const, limb: sol.arms.B, spec: o.pose.armB },
  ];
  const isFront = (a: (typeof armList)[number]) => a.spec.front ?? (!turned || a.limb.near);
  const legList = [
    { id: "A" as const, limb: sol.legs.A, spec: o.pose.legA },
    { id: "B" as const, limb: sol.legs.B, spec: o.pose.legB },
  ].sort((a, b) => Number(a.limb.near) - Number(b.limb.near));

  armList.filter((a) => !isFront(a) && !a.spec.overHead).forEach((a) => drawArm(a.id, a.limb, a.spec, turned));
  legList.forEach((l) => drawLeg(l.id, l.limb, l.spec, turned && !l.limb.near));
  drawTorso();
  outfit.accessories.filter((a) => a.layer === "torso").forEach((a) => a.draw(ctx));
  outfit.accessories.filter((a) => a.layer === "behindHead").forEach((a) => a.draw(ctx));
  armList.filter((a) => isFront(a) && !a.spec.overHead).forEach((a) => drawArm(a.id, a.limb, a.spec, false));
  if (o.pose.tuckB) drawUpperArm("A", sol.arms.A);
  drawHead();
  if (isSweat) drawCollarFront();
  outfit.accessories.filter((a) => a.layer === "head").forEach((a) => a.draw(ctx));
  armList.filter((a) => a.spec.overHead).forEach((a) => drawArm(a.id, a.limb, a.spec, false));
};

/** Cadre en cm du personnage (pour les textures et la planche). */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const characterSvg = (o: Omit<DrawOpts, "origin"> & { box: Box; lit?: boolean }): { svg: string; w: number; h: number } => {
  const w = Math.round((o.box.x1 - o.box.x0) * o.S);
  const h = Math.round((o.box.y1 - o.box.y0) * o.S);
  const s = new Svg(w, h, o.S / SCREEN_PX_PER_CM);
  drawCharacter(s, { ...o, origin: [-o.box.x0 * o.S, o.box.y1 * o.S] });
  return { svg: o.lit === false ? s.toString() : litSvg(s, o.box, o.S, o.light ?? DAY_LIGHT), w, h };
};

/**
 * Lumière de la rue sur tout le personnage (masquée par sa silhouette) :
 * lumière chaude venant de la gauche, côté droit teinté du bleu-violet des ombres du décor,
 * et pieds un peu plus sombres (rebond du sol), pour qu'il appartienne à la scène.
 */
const litSvg = (s: Svg, box: Box, S: number, L: Light): string => {
  const w = Math.round((box.x1 - box.x0) * S);
  const h = Math.round((box.y1 - box.y0) * S);
  const defs = `${s.defs.join("")}
<g id="chBody">${s.parts.join("")}</g>
<mask id="chMask" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><use href="#chBody"/></mask>
<linearGradient id="chSide" x1="${L.from === "right" ? 1 : 0}" y1="0" x2="${L.from === "right" ? 0 : 1}" y2="0.18">
  <stop offset="0" stop-color="${L.warm}"/><stop offset="0.42" stop-color="#fff4e6"/><stop offset="0.62" stop-color="#ece7f6"/><stop offset="1" stop-color="${L.cool}"/>
</linearGradient>
<linearGradient id="chFloor" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#ffffff"/><stop offset="0.62" stop-color="#ffffff"/><stop offset="1" stop-color="#d3cdea"/>
</linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs><use href="#chBody"/><g mask="url(#chMask)" style="mix-blend-mode:multiply"><rect width="${w}" height="${h}" fill="url(#chSide)"/><rect width="${w}" height="${h}" fill="url(#chFloor)"/>${L.ambient ? `<rect width="${w}" height="${h}" fill="${L.ambient}"/>` : ""}</g></svg>`;
};
